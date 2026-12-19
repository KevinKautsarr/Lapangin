-- Penyewa bisa memindahkan booking lunas miliknya ke jam lain, sekali, tanpa selisih bayar.
-- Barisnya diubah di tempat, jadi no_overlap dan staff_no_overlap tetap menjaga bentrok,
-- dan booking boleh bergeser ke jam yang beririsan dengan jam lamanya sendiri.

alter table public.bookings
  -- Jam mulai sebelum dipindah; terisi berarti jatah pindahnya sudah dipakai.
  add column rescheduled_from timestamptz;

create function public.reschedule_booking(p_booking_id uuid, p_start_at timestamptz)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings;
  v_court public.courts;
  v_task public.booking_staff;
  v_staff_id uuid;
  v_assigned boolean;
  v_hours integer;
  v_old_hour integer;
  v_local timestamp := p_start_at at time zone 'Asia/Jakarta';
  v_hour integer := extract(hour from v_local);
  v_old_price integer := 0;
  v_new_price integer := 0;
  i integer;
begin
  select * into v_row from public.bookings
   where id = p_booking_id and user_id = auth.uid() and kind = 'online' for update;
  if not found then
    raise exception 'Booking tidak ditemukan' using errcode = 'P0001';
  end if;
  if v_row.status <> 'lunas' then
    raise exception 'Hanya booking lunas yang bisa dipindah' using errcode = 'P0001';
  end if;
  if v_row.rescheduled_from is not null then
    raise exception 'Booking ini sudah pernah dipindah' using errcode = 'P0001';
  end if;
  if v_row.start_at < now() + interval '3 hours' then
    raise exception 'Booking hanya bisa dipindah paling lambat 3 jam sebelum main' using errcode = 'P0001';
  end if;

  v_hours := round(extract(epoch from v_row.end_at - v_row.start_at) / 3600);
  v_old_hour := extract(hour from v_row.start_at at time zone 'Asia/Jakarta');

  if p_start_at is null or date_trunc('hour', p_start_at) <> p_start_at then
    raise exception 'Booking harus mulai tepat di awal jam' using errcode = 'P0001';
  end if;
  if p_start_at = v_row.start_at then
    raise exception 'Pilih jam yang berbeda dari jadwal sekarang' using errcode = 'P0001';
  end if;
  if v_hour < 8 or v_hour + v_hours > 23 then
    raise exception 'Jam di luar jam buka' using errcode = 'P0001';
  end if;
  if p_start_at <= now() then
    raise exception 'Jam itu sudah lewat' using errcode = 'P0001';
  end if;
  if v_local::date > (now() at time zone 'Asia/Jakarta')::date + 13 then
    raise exception 'Booking paling jauh 14 hari ke depan' using errcode = 'P0001';
  end if;

  select * into v_court from public.courts where id = v_row.court_id;
  if not found or not v_court.is_active then
    raise exception 'Lapangan tidak tersedia' using errcode = 'P0001';
  end if;

  -- Keduanya memakai tarif sekarang: yang dibandingkan siang/malamnya, bukan kenaikan harga sejak dibayar.
  for i in 0 .. v_hours - 1 loop
    v_old_price := v_old_price + case when v_old_hour + i >= 17 then v_court.price_night else v_court.price_day end;
    v_new_price := v_new_price + case when v_hour + i >= 17 then v_court.price_night else v_court.price_day end;
  end loop;
  if v_old_price <> v_new_price then
    raise exception 'Harga jam itu berbeda. Pilih jam dengan harga yang sama' using errcode = 'P0001';
  end if;

  perform public.expire_stale_bookings();

  begin
    update public.bookings
       set start_at = p_start_at,
           end_at = p_start_at + make_interval(hours => v_hours),
           rescheduled_from = v_row.start_at
     where id = v_row.id
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'Jam itu sudah dipesan orang lain' using errcode = 'P0001';
  end;

  -- Petugas yang sama didahulukan; kalau bentrok, petugas aktif lain. Tarif yang sudah dibayar tidak berubah.
  for v_task in select * from public.booking_staff where booking_id = v_row.id and active order by kind loop
    v_assigned := false;
    for v_staff_id in
      select s.id from public.staff s
       where s.kind = v_task.kind and s.is_active
       order by (s.id = v_task.staff_id) desc, s.created_at, s.id
    loop
      begin
        update public.booking_staff
           set staff_id = v_staff_id, start_at = v_row.start_at, end_at = v_row.end_at
         where booking_id = v_row.id and kind = v_task.kind;
        v_assigned := true;
        exit;
      exception when exclusion_violation then
        null;
      end;
    end loop;
    if not v_assigned then
      raise exception '% sudah penuh di jam itu',
        case v_task.kind when 'wasit' then 'Wasit' else 'Fotografer' end
        using errcode = 'P0001';
    end if;
  end loop;

  return v_row;
end;
$$;

revoke execute on function public.reschedule_booking(uuid, timestamptz) from public, anon;
grant execute on function public.reschedule_booking(uuid, timestamptz) to authenticated, service_role;
