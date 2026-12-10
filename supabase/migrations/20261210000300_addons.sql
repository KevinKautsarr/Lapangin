-- Tambahan wasit dan fotografer.
-- Staf lapangan didaftarkan pengelola; saat booking, database menugaskan staf yang kosong.
-- Satu staf tidak bisa bertugas di dua booking yang jamnya beririsan (exclusion constraint),
-- dan tugasnya dilepas otomatis saat booking batal atau kedaluwarsa.

create type public.service_kind as enum ('wasit', 'fotografer');

create table public.services (
  kind public.service_kind primary key,
  price_per_hour integer not null check (price_per_hour > 0 and price_per_hour <= 10000000),
  is_active boolean not null default true
);

insert into public.services (kind, price_per_hour) values ('wasit', 50000), ('fotografer', 75000);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 60),
  kind public.service_kind not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.booking_staff (
  booking_id uuid not null references public.bookings (id) on delete cascade,
  kind public.service_kind not null,
  staff_id uuid not null references public.staff (id) on delete restrict,
  price_per_hour integer not null check (price_per_hour > 0),
  subtotal integer not null check (subtotal > 0),
  start_at timestamptz not null,
  end_at timestamptz not null,
  active boolean not null default true,
  primary key (booking_id, kind),
  check (end_at > start_at),
  constraint staff_no_overlap exclude using gist (
    staff_id with =,
    tstzrange(start_at, end_at, '[)') with &&
  ) where (active)
);

create index booking_staff_staff_idx on public.booking_staff (staff_id, start_at);

-- ---------- Lepas tugas saat booking batal/kedaluwarsa ----------
create function public.release_booking_staff()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.status in ('batal', 'kedaluwarsa') and old.status is distinct from new.status then
    update public.booking_staff set active = false where booking_id = new.id and active;
  end if;
  return null;
end;
$$;

create trigger release_booking_staff
  after update of status on public.bookings
  for each row execute function public.release_booking_staff();

-- ---------- create_booking dengan layanan tambahan ----------
drop function public.create_booking(uuid, timestamptz, integer);

create function public.create_booking(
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
  foreach v_kind in array v_kinds loop
    select * into v_service from public.services where kind = v_kind;
    v_assigned := false;
    for v_staff_id in
      select s.id from public.staff s where s.kind = v_kind and s.is_active order by s.created_at, s.id
    loop
      begin
        insert into public.booking_staff (booking_id, kind, staff_id, price_per_hour, subtotal, start_at, end_at)
        values (v_row.id, v_kind, v_staff_id, v_service.price_per_hour, v_service.price_per_hour * p_hours,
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

-- ---------- Jadwal staf untuk semua orang (tanpa nama/ID) ----------
create function public.get_staff_schedule(p_date date)
returns table (kind public.service_kind, price_per_hour integer, slot integer, busy_hours integer[])
language sql
stable
security definer
set search_path = public
as $$
  select s.kind,
         sv.price_per_hour,
         (row_number() over (partition by s.kind order by s.created_at, s.id))::integer as slot,
         array(
           select h::integer
             from generate_series(8, 22) as h
            where exists (
              select 1
                from public.booking_staff bs
                join public.bookings b on b.id = bs.booking_id
               where bs.staff_id = s.id
                 and bs.active
                 and (b.status = 'lunas' or (b.status = 'menunggu_bayar' and b.expires_at > now()))
                 and tstzrange(bs.start_at, bs.end_at, '[)') && tstzrange(
                       (p_date + make_interval(hours => h)) at time zone 'Asia/Jakarta',
                       (p_date + make_interval(hours => h + 1)) at time zone 'Asia/Jakarta',
                       '[)')
            )
            order by h
         ) as busy_hours
    from public.staff s
    join public.services sv on sv.kind = s.kind
   where s.is_active and sv.is_active
   order by s.kind, slot;
$$;

-- ---------- Pemasukan dari tambahan. Hanya pengelola ----------
create function public.addon_revenue(p_from date, p_to date)
returns bigint
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.is_pengelola() then
    raise exception 'Khusus pengelola' using errcode = 'P0001';
  end if;
  return (
    select coalesce(sum(bs.subtotal), 0)::bigint
      from public.booking_staff bs
      join public.bookings b on b.id = bs.booking_id
     where b.status = 'lunas'
       and (b.start_at at time zone 'Asia/Jakarta')::date between p_from and p_to
  );
end;
$$;

-- ---------- Hak akses fungsi ----------
revoke execute on function public.release_booking_staff() from public, anon, authenticated;
revoke execute on function public.create_booking(uuid, timestamptz, integer, public.service_kind[]) from public, anon;
revoke execute on function public.addon_revenue(date, date) from public, anon;
grant execute on function public.create_booking(uuid, timestamptz, integer, public.service_kind[]) to authenticated, service_role;
grant execute on function public.get_staff_schedule(date) to anon, authenticated, service_role;
grant execute on function public.addon_revenue(date, date) to authenticated, service_role;

-- ---------- Hak akses tabel (RLS di bawah tetap membatasi baris) ----------
grant select on public.services to anon, authenticated;
grant update (price_per_hour, is_active) on public.services to authenticated;
grant select on public.staff to authenticated;
grant insert (name, kind, is_active) on public.staff to authenticated;
grant update (name, is_active) on public.staff to authenticated;
grant select on public.booking_staff to authenticated;
grant all on public.services, public.staff, public.booking_staff to service_role;

-- ---------- RLS ----------
alter table public.services enable row level security;
alter table public.staff enable row level security;
alter table public.booking_staff enable row level security;

create policy "layanan: semua bisa baca" on public.services
  for select using (true);
create policy "layanan: pengelola ubah" on public.services
  for update to authenticated using (public.is_pengelola()) with check (public.is_pengelola());

-- Penyewa hanya melihat staf yang bertugas di booking miliknya.
create policy "staf: pengelola atau yang bertugas di booking sendiri" on public.staff
  for select to authenticated using (
    public.is_pengelola()
    or exists (
      select 1 from public.booking_staff bs
        join public.bookings b on b.id = bs.booking_id
       where bs.staff_id = staff.id and b.user_id = auth.uid()
    )
  );
create policy "staf: pengelola tambah" on public.staff
  for insert to authenticated with check (public.is_pengelola());
create policy "staf: pengelola ubah" on public.staff
  for update to authenticated using (public.is_pengelola()) with check (public.is_pengelola());

create policy "penugasan: booking sendiri atau pengelola" on public.booking_staff
  for select to authenticated using (
    exists (
      select 1 from public.bookings b
       where b.id = booking_staff.booking_id and (b.user_id = auth.uid() or public.is_pengelola())
    )
  );
-- Tidak ada policy tulis untuk booking_staff: penugasan hanya lewat create_booking.
