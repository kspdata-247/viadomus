-- Users table (extends Supabase auth.users)
create table public.users (
  id uuid references auth.users(id) on delete cascade primary key,
  email text not null,
  plan text not null default 'free' check (plan in ('free','starter','growth','pro')),
  reports_used integer not null default 0,
  deals_used integer not null default 0,
  reports_limit integer not null default 3,
  deals_limit integer not null default 1,
  stripe_customer_id text,
  created_at timestamptz not null default now()
);

-- Market cache (zip-level snapshots, 30-day TTL)
create table public.market_cache (
  zip text primary key,
  data jsonb not null,
  cached_at timestamptz not null default now()
);

-- Saved reports
create table public.saved_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  zip text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- Deal analyses
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  address text not null,
  data jsonb not null,
  created_at timestamptz not null default now()
);

-- Stripe subscriptions
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade not null,
  stripe_subscription_id text unique not null,
  stripe_customer_id text not null,
  plan text not null,
  status text not null,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

-- API usage log
create table public.api_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.users(id) on delete cascade,
  endpoint text not null,
  zip text,
  address text,
  created_at timestamptz not null default now()
);

-- Waitlist
create table public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text unique not null,
  created_at timestamptz not null default now()
);

-- RLS
alter table public.users enable row level security;
alter table public.market_cache enable row level security;
alter table public.saved_reports enable row level security;
alter table public.deals enable row level security;
alter table public.subscriptions enable row level security;
alter table public.api_usage enable row level security;
alter table public.waitlist enable row level security;

-- Policies
create policy "Users can read own data" on public.users for select using (auth.uid() = id);
create policy "Users can update own data" on public.users for update using (auth.uid() = id);
create policy "Market cache is public" on public.market_cache for select using (true);
create policy "Users can read own reports" on public.saved_reports for select using (auth.uid() = user_id);
create policy "Users can insert own reports" on public.saved_reports for insert with check (auth.uid() = user_id);
create policy "Users can read own deals" on public.deals for select using (auth.uid() = user_id);
create policy "Users can insert own deals" on public.deals for insert with check (auth.uid() = user_id);
create policy "Users can read own subscriptions" on public.subscriptions for select using (auth.uid() = user_id);
create policy "Anyone can join waitlist" on public.waitlist for insert with check (true);

-- Auto-create user row on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Monthly usage reset
create or replace function public.reset_monthly_usage()
returns void language plpgsql security definer as $$
begin
  update public.users set reports_used = 0, deals_used = 0;
end;
$$;

-- Increment reports used
create or replace function public.increment_reports_used(user_id uuid)
returns void language plpgsql security definer as $$
begin
  update public.users set reports_used = reports_used + 1 where id = user_id;
end;
$$;
