-- Akun demo dipakai bersama oleh siapa saja, jadi kata sandi dan emailnya tidak boleh diganti
-- lewat API. Akun demo ditandai app_metadata.demo = true (hanya bisa diisi service_role).
-- Skrip reset-demo membuat ulang akun demo, bukan mengubahnya.
create function public.protect_demo_accounts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if coalesce(old.raw_app_meta_data ->> 'demo', '') = 'true'
     and (new.encrypted_password is distinct from old.encrypted_password
          or new.email is distinct from old.email
          or new.raw_app_meta_data is distinct from old.raw_app_meta_data) then
    raise exception 'Akun demo tidak bisa diubah' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke execute on function public.protect_demo_accounts() from public, anon, authenticated;

create trigger protect_demo_accounts
  before update on auth.users
  for each row execute function public.protect_demo_accounts();

-- Batasi booking yang menunggu bayar: maksimal 3 per akun, supaya satu akun
-- tidak bisa menahan banyak jam sekaligus.
create or replace function public.create_booking(p_court_id uuid, p_start_at timestamptz, p_hours integer)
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

  return v_row;
end;
$$;

revoke execute on function public.create_booking(uuid, timestamptz, integer) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, integer) to authenticated, service_role;
