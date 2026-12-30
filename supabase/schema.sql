-- ChillyZR License Manager schema
-- Run only after checking your existing tables. This script creates the expected
-- columns when the tables do not already exist; it does not drop existing data.

create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.licenses (
  id uuid primary key default gen_random_uuid(),
  license_key text not null unique,
  status text not null default 'active' check (status in ('active','blocked')),
  expires_at timestamptz,
  max_devices integer not null default 1 check (max_devices >= 1),
  created_at timestamptz not null default now()
);

create table if not exists public.license_devices (
  id uuid primary key default gen_random_uuid(),
  license_id uuid not null references public.licenses(id) on delete cascade,
  device_id text not null,
  device_name text,
  created_at timestamptz not null default now(),
  unique (license_id, device_id)
);

alter table public.admin_users enable row level security;
alter table public.licenses enable row level security;
alter table public.license_devices enable row level security;

-- Admin membership is checked against the authenticated user's own ID.
drop policy if exists "admin can read own admin row" on public.admin_users;
create policy "admin can read own admin row" on public.admin_users
for select to authenticated using (user_id = auth.uid());

drop policy if exists "admins manage licenses" on public.licenses;
create policy "admins manage licenses" on public.licenses
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

drop policy if exists "admins manage license devices" on public.license_devices;
create policy "admins manage license devices" on public.license_devices
for all to authenticated
using (exists (select 1 from public.admin_users a where a.user_id = auth.uid()))
with check (exists (select 1 from public.admin_users a where a.user_id = auth.uid()));

-- Do not add a public signup flow. Create the single admin user in
-- Supabase Dashboard > Authentication > Users, then add that user's UUID:
-- insert into public.admin_users (user_id) values ('ADMIN_AUTH_USER_UUID');
