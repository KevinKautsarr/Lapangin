-- Lapangin: skema, aturan booking, dan keamanan data
create extension if not exists btree_gist;

-- ---------- Tipe ----------
create type public.booking_status as enum ('menunggu_bayar', 'lunas', 'batal', 'kedaluwarsa');

-- ---------- Tabel ----------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  role text not null default 'penyewa' check (role in ('penyewa', 'pengelola')),
  created_at timestamptz not null default now()
);

create table public.courts (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) > 0),
  description text,
  price_day integer not null check (price_day > 0),
  price_night integer not null check (price_night > 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts (id) on delete restrict,
  user_id uuid not null references public.profiles (id) on delete cascade,
  start_at timestamptz not null,
  end_at timestamptz not null,
  status public.booking_status not null default 'menunggu_bayar',
  total_price integer not null check (total_price > 0),
  expires_at timestamptz not null,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  check (end_at > start_at),
  constraint no_overlap exclude using gist (
    court_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (status in ('menunggu_bayar', 'lunas'))
);

create index bookings_user_idx on public.bookings (user_id, start_at desc);
create index bookings_start_idx on public.bookings (start_at);

-- ---------- Profil otomatis ----------
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Helper ----------
create function public.is_pengelola()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'pengelola');
$$;

create function public.expire_stale_bookings()
returns void
language sql
security definer
set search_path = public
as $$
  update public.bookings
     set status = 'kedaluwarsa'
   where status = 'menunggu_bayar' and expires_at < now();
$$;

-- Jam terisi pada satu tanggal WIB, tanpa data pemesan. Untuk semua orang.
create function public.get_taken_slots(p_court_id uuid, p_date date)
returns table (start_at timestamptz, end_at timestamptz)
language sql
stable
security definer
set search_path = public
as $$
  select b.start_at, b.end_at
    from public.bookings b
   where b.court_id = p_court_id
     and (b.start_at at time zone 'Asia/Jakarta')::date = p_date
     and (b.status = 'lunas' or (b.status = 'menunggu_bayar' and b.expires_at > now()))
   order by b.start_at;
$$;

-- ---------- Booking ----------
create function public.create_booking(p_court_id uuid, p_start_at timestamptz, p_hours integer)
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

create function public.pay_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings;
begin
  select * into v_row from public.bookings where id = p_booking_id and user_id = auth.uid() for update;
  if not found or v_row.status <> 'menunggu_bayar' then
    raise exception 'Booking tidak bisa dibayar' using errcode = 'P0001';
  end if;
  if v_row.expires_at <= now() then
    -- Statusnya ditandai kedaluwarsa oleh expire_stale_bookings.
    raise exception 'Waktu bayar sudah habis' using errcode = 'P0001';
  end if;
  update public.bookings set status = 'lunas', paid_at = now() where id = p_booking_id
  returning * into v_row;
  return v_row;
end;
$$;

create function public.cancel_booking(p_booking_id uuid)
returns public.bookings
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.bookings;
  v_admin boolean := public.is_pengelola();
begin
  select * into v_row from public.bookings where id = p_booking_id for update;
  if not found or (v_row.user_id <> auth.uid() and not v_admin) then
    raise exception 'Booking tidak ditemukan' using errcode = 'P0001';
  end if;
  if v_admin and v_row.status in ('menunggu_bayar', 'lunas') then
    null;
  elsif v_row.user_id = auth.uid() and v_row.status = 'menunggu_bayar' then
    null;
  else
    raise exception 'Booking ini tidak bisa dibatalkan' using errcode = 'P0001';
  end if;
  update public.bookings set status = 'batal' where id = p_booking_id returning * into v_row;
  return v_row;
end;
$$;

-- Pemasukan per tanggal WIB. Hanya pengelola.
create function public.revenue_summary(p_from date, p_to date)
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
       and (b.start_at at time zone 'Asia/Jakarta')::date between p_from and p_to
     group by 1
     order by 1;
end;
$$;

-- ---------- Hak akses fungsi ----------
revoke execute on function public.create_booking(uuid, timestamptz, integer) from public, anon;
revoke execute on function public.pay_booking(uuid) from public, anon;
revoke execute on function public.cancel_booking(uuid) from public, anon;
revoke execute on function public.revenue_summary(date, date) from public, anon;
revoke execute on function public.expire_stale_bookings() from public, anon;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
grant execute on function public.create_booking(uuid, timestamptz, integer) to authenticated;
grant execute on function public.pay_booking(uuid) to authenticated;
grant execute on function public.cancel_booking(uuid) to authenticated;
grant execute on function public.revenue_summary(date, date) to authenticated;
grant execute on function public.expire_stale_bookings() to authenticated;
grant execute on function public.get_taken_slots(uuid, date) to anon, authenticated;
grant execute on function public.is_pengelola() to anon, authenticated;

-- ---------- Hak akses tabel (RLS di bawah tetap membatasi baris) ----------
grant select on public.courts to anon, authenticated;
grant insert, update on public.courts to authenticated;
grant select on public.bookings to authenticated;
grant select on public.profiles to authenticated;

-- ---------- RLS ----------
alter table public.profiles enable row level security;
alter table public.courts enable row level security;
alter table public.bookings enable row level security;

create policy "profil: baca milik sendiri atau pengelola" on public.profiles
  for select using (id = auth.uid() or public.is_pengelola());
create policy "profil: ubah milik sendiri" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
-- Penyewa hanya boleh mengubah nama, bukan peran.
revoke update on public.profiles from anon, authenticated;
grant update (full_name) on public.profiles to authenticated;

create policy "lapangan: semua bisa baca" on public.courts
  for select using (true);
create policy "lapangan: pengelola tambah" on public.courts
  for insert to authenticated with check (public.is_pengelola());
create policy "lapangan: pengelola ubah" on public.courts
  for update to authenticated using (public.is_pengelola()) with check (public.is_pengelola());

create policy "booking: baca milik sendiri atau pengelola" on public.bookings
  for select using (user_id = auth.uid() or public.is_pengelola());
-- Tidak ada policy insert/update/delete: semua perubahan lewat fungsi RPC.
