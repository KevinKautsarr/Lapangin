-- create_booking membaca tarif layanan tambahan sekali saja.
-- Sebelumnya tarif dibaca lagi saat penugasan staf; perubahan tarif di sela itu
-- membuat total_price tidak sama dengan jumlah subtotal booking_staff.
-- Tanda tangan, pesan galat, dan hak akses tidak berubah.

create or replace function public.create_booking(
  p_court_id uuid,
  p_start_at timestamptz,
  p_hours integer,
  p_services public.service_kind[] default '{}'
)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_court public.courts;
  v_local timestamp := p_start_at at time zone 'Asia/Jakarta';
  v_hour integer := extract(hour from v_local);
  v_today date := (now() at time zone 'Asia/Jakarta')::date;
  v_total integer := 0;
  v_row public.bookings;
  v_kinds public.service_kind[];
  v_kind public.service_kind;
  v_service public.services;
  v_prices integer[] := '{}';
  v_n integer;
  v_staff_id uuid;
  v_assigned boolean;
  i integer;
begin
  if auth.uid() is null then
    raise exception 'Masuk dulu untuk memesan' using errcode = 'P0001';
  end if;
  if p_hours is null or p_hours < 1 or p_hours > 3 then
    raise exception 'Durasi 1 sampai 3 jam' using errcode = 'P0001';
  end if;
  if date_trunc('hour', p_start_at) <> p_start_at then
    raise exception 'Booking harus mulai tepat di awal jam' using errcode = 'P0001';
  end if;
  if v_hour < 8 then
    raise exception 'Lapangan buka mulai 08.00' using errcode = 'P0001';
  end if;
  if v_hour + p_hours > 23 then
    raise exception 'Booking harus selesai paling lambat 23.00' using errcode = 'P0001';
  end if;
  if p_start_at <= now() then
    raise exception 'Jam itu sudah lewat' using errcode = 'P0001';
  end if;
  if v_local::date > v_today + 13 then
    raise exception 'Booking paling jauh 14 hari ke depan' using errcode = 'P0001';
  end if;

  select * into v_court from public.courts where id = p_court_id;
  if not found or not v_court.is_active then
    raise exception 'Lapangan tidak tersedia' using errcode = 'P0001';
  end if;

  for i in 0 .. p_hours - 1 loop
    v_total := v_total + case when v_hour + i >= 17 then v_court.price_night else v_court.price_day end;
  end loop;

  -- Layanan unik (urut wasit, fotografer); tarif dibaca sekali dan disalin ke penugasan.
  v_kinds := array(select distinct k from unnest(coalesce(p_services, '{}'::public.service_kind[])) as k order by k);
  foreach v_kind in array v_kinds loop
    select * into v_service from public.services where kind = v_kind;
    if not found or not v_service.is_active then
      raise exception 'Layanan itu sedang tidak tersedia' using errcode = 'P0001';
    end if;
    v_prices := v_prices || v_service.price_per_hour;
    v_total := v_total + v_service.price_per_hour * p_hours;
  end loop;

  perform public.expire_stale_bookings();

  if (select count(*) from public.bookings
       where user_id = auth.uid() and status = 'menunggu_bayar' and expires_at > now()) >= 3 then
    raise exception 'Selesaikan atau batalkan booking yang menunggu bayar dulu' using errcode = 'P0001';
  end if;

  begin
    insert into public.bookings (court_id, user_id, start_at, end_at, total_price, expires_at)
    values (p_court_id, auth.uid(), p_start_at, p_start_at + make_interval(hours => p_hours),
            v_total, now() + interval '15 minutes')
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'Jam itu sudah dipesan orang lain' using errcode = 'P0001';
  end;

  -- Tugaskan staf aktif pertama yang kosong; bentrok berarti coba orang berikutnya.
  -- Kalau tidak ada yang kosong, seluruh booking dibatalkan bersama exception ini.
  for v_n in 1 .. coalesce(array_length(v_kinds, 1), 0) loop
    v_kind := v_kinds[v_n];
    v_assigned := false;
    for v_staff_id in
      select s.id from public.staff s where s.kind = v_kind and s.is_active order by s.created_at, s.id
    loop
      begin
        insert into public.booking_staff (booking_id, kind, staff_id, price_per_hour, subtotal, start_at, end_at)
        values (v_row.id, v_kind, v_staff_id, v_prices[v_n], v_prices[v_n] * p_hours,
                v_row.start_at, v_row.end_at);
        v_assigned := true;
        exit;
      exception when exclusion_violation then
        null;
      end;
    end loop;
    if not v_assigned then
      raise exception '% sudah penuh di jam itu',
        case v_kind when 'wasit' then 'Wasit' else 'Fotografer' end
        using errcode = 'P0001';
    end if;
  end loop;

  return v_row;
end;
$$;
