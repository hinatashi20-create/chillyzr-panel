# ChillyZR License Manager

Dark-mode admin panel for managing ChillyZR license keys with Next.js and Supabase.

## Features
- Single-admin sign-in; no public signup page.
- Create random `CZR-XXXX-XXXX-XXXX` keys.
- Set expiry and device limit.
- Search, copy, block/unblock and delete keys.
- View registered devices and remove devices.
- Dashboard counts for active, blocked and expired keys.
- Supabase Auth and Row Level Security (RLS).

## 1. Supabase
The app expects these tables and columns:
- `admin_users(user_id uuid)`
- `licenses(id, license_key, status, expires_at, max_devices, created_at)`
- `license_devices(id, license_id, device_id, device_name, created_at)`

Review `supabase/schema.sql` before running it. If tables already exist with different column names, do not run it blindly; adapt the app/schema to the existing structure first.

Create the one admin user in Supabase Authentication. Copy that user's UUID and add it to `admin_users`:
```sql
insert into public.admin_users (user_id)
values ('PASTE_AUTH_USER_UUID_HERE');
```
Disable public signups in Supabase Authentication settings. Never put a Supabase `service_role` key in this project.

## 2. Environment variables
Copy `.env.example` to `.env.local` for local development and set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or Supabase publishable key)

The anon/publishable key is intended for browser use; RLS must be enabled and correctly configured.

## 3. Run locally
```bash
npm install
npm run dev
```
Open http://localhost:3000.

## 4. Deploy to Vercel
Import this repository, keep Root Directory `./`, set Framework Preset to Next.js (auto-detected after source is pushed), and add the two environment variables in Project Settings > Environment Variables. Deploy. Add `www.chillyzr.cv` in Settings > Domains after deployment.

## Important
This is an admin management interface. It does not implement the public license-validation API used by a separate app/game. Do not expose database service credentials. Device registration and enforcement should be performed by a trusted backend with its own rate limits and validation logic, not by trusting browser input.
