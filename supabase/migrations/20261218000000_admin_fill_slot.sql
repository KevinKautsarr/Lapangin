-- Pengelola bisa mengisi jam kosong: booking manual (pelanggan datang/menelepon) atau tutup jam.
-- Keduanya baris di bookings, jadi constraint no_overlap tetap satu-satunya penjaga bentrok
-- dan get_taken_slots langsung menampilkan jamnya sebagai terisi bagi penyewa.

alter table public.bookings
  add column kind text not null default 'online' check (kind in ('online', 'manual', 'tutup')),
  -- Nama pelanggan (manual) atau alasan (tutup).
  add column label text check (length(trim(label)) between 1 and 60);

alter table public.bookings
  add constraint bookings_manual_label check (kind <> 'manual' or label is not null);

-- Jam tutup tidak punya harga.
alter table public.bookings drop constraint bookings_total_price_check;
alter table public.bookings
  add constraint bookings_total_price_check check (total_price > 0 or (kind = 'tutup' and total_price = 0));

create function public.admin_fill_slot(
  p_court_id uuid,
  p_start_at timestamptz,
  p_hours integer,
  p_kind text,
  p_label text default null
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
  v_label text := nullif(trim(p_label), '');
  v_max integer := case when p_kind = 'manual' then 3 else 15 end;
  v_total integer := 0;
  v_row public.bookings;
  i integer;
begin
  if not public.is_pengelola() then
    raise exception 'Khusus pengelola' using errcode = 'P0001';
  end if;
  if p_kind is null or p_kind not in ('manual', 'tutup') then
    raise exception 'Pilih booking manual atau tutup jam' using errcode = 'P0001';
  end if;
  if p_kind = 'manual' and v_label is null then
    raise exception 'Isi nama pelanggan' using errcode = 'P0001';
  end if;
  if length(v_label) > 60 then
    raise exception 'Paling panjang 60 karakter' using errcode = 'P0001';
  end if;
  if p_hours is null or p_hours < 1 or p_hours > v_max then
    raise exception 'Durasi 1 sampai % jam', v_max using errcode = 'P0001';
  end if;
  if p_start_at is null or date_trunc('hour', p_start_at) <> p_start_at then
    raise exception 'Harus mulai tepat di awal jam' using errcode = 'P0001';
  end if;
  if v_hour < 8 or v_hour + p_hours > 23 then
    raise exception 'Jam di luar jam buka' using errcode = 'P0001';
  end if;
  -- Jam yang sedang berjalan masih boleh diisi (pelanggan datang langsung).
  if p_start_at + interval '1 hour' <= now() then
    raise exception 'Jam itu sudah lewat' using errcode = 'P0001';
  end if;
  if v_local::date > (now() at time zone 'Asia/Jakarta')::date + 90 then
    raise exception 'Paling jauh 90 hari ke depan' using errcode = 'P0001';
  end if;

  select * into v_court from public.courts where id = p_court_id;
  if not found or not v_court.is_active then
    raise exception 'Lapangan tidak tersedia' using errcode = 'P0001';
  end if;

  if p_kind = 'manual' then
    for i in 0 .. p_hours - 1 loop
      v_total := v_total + case when v_hour + i >= 17 then v_court.price_night else v_court.price_day end;
    end loop;
  end if;

  perform public.expire_stale_bookings();

  begin
    insert into public.bookings (court_id, user_id, start_at, end_at, status, total_price, expires_at, paid_at, kind, label)
    values (p_court_id, auth.uid(), p_start_at, p_start_at + make_interval(hours => p_hours),
            'lunas', v_total, now(), case when p_kind = 'manual' then now() end, p_kind, v_label)
    returning * into v_row;
  exception when exclusion_violation then
    raise exception 'Sebagian jam itu sudah terisi' using errcode = 'P0001';
  end;

  return v_row;
end;
$$;

revoke execute on function public.admin_fill_slot(uuid, timestamptz, integer, text, text) from public, anon;
grant execute on function public.admin_fill_slot(uuid, timestamptz, integer, text, text) to authenticated, service_role;

-- Jam tutup bukan booking: jangan ikut dihitung di pemasukan.
create or replace function public.revenue_summary(p_from date, p_to date)
returns table (day date, total bigint, count bigint)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_pengelola() then
    raise exception 'Khusus pengelola' using errcode = 'P0001';
  end if;
  return query
    select (b.start_at at time zone 'Asia/Jakarta')::date as day,
           sum(b.total_price)::bigint,
           count(*)::bigint
      from public.bookings b
     where b.status = 'lunas'
       and b.kind <> 'tutup'
       and (b.start_at at time zone 'Asia/Jakarta')::date between p_from and p_to
     group by 1
     order by 1;
end;
$$;
