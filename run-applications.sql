-- Grove Creator Application (talent pool), creator size badges, and in-site notifications.
-- Safe to run more than once.

-- 1) Applications: one per creator, they can update it any time
create table if not exists public.creator_applications (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 80),
  phone text check (char_length(phone) <= 30),
  location text check (char_length(location) <= 80),
  main_platform text not null check (main_platform in ('tiktok','instagram','facebook','youtube','threads','x')),
  accounts jsonb not null default '{}'::jsonb,           -- {"tiktok": "https://...", ...}
  followers integer not null check (followers between 0 and 1000000000),
  avg_views text check (char_length(avg_views) <= 40),
  niches text[] not null default '{}',
  samples text[] not null default '{}',
  languages text[] not null default '{}',
  brand_deals text check (char_length(brand_deals) <= 300),
  rate text check (char_length(rate) <= 120),
  paid_ads text check (char_length(paid_ads) <= 40),
  pitch text check (char_length(pitch) <= 600),
  status text not null default 'new' check (status in ('new','in_pool','contacted','not_a_fit')),
  verified_followers integer check (verified_followers between 0 and 1000000000),
  verified_at timestamptz,
  admin_note text check (char_length(admin_note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.creator_applications enable row level security;
revoke all on public.creator_applications from anon;
grant select, insert, update on public.creator_applications to authenticated;

drop policy if exists apps_own_read on public.creator_applications;
create policy apps_own_read on public.creator_applications for select using (user_id = auth.uid() or public.is_admin());
drop policy if exists apps_own_insert on public.creator_applications;
create policy apps_own_insert on public.creator_applications for insert with check (user_id = auth.uid());
drop policy if exists apps_update on public.creator_applications;
create policy apps_update on public.creator_applications for update using (user_id = auth.uid() or public.is_admin()) with check (user_id = auth.uid() or public.is_admin());

-- creators can't set the admin-only fields on their own row
create or replace function public.apps_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then
    if tg_op = 'INSERT' then
      new.status := 'new'; new.verified_followers := null; new.verified_at := null; new.admin_note := null;
    else
      new.status := old.status; new.verified_followers := old.verified_followers; new.verified_at := old.verified_at; new.admin_note := old.admin_note;
      -- a changed follower count needs checking again
      if new.followers is distinct from old.followers or new.accounts is distinct from old.accounts then new.verified_at := null; new.verified_followers := null; end if;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists apps_guard on public.creator_applications;
create trigger apps_guard before insert or update on public.creator_applications for each row execute function public.apps_guard();

-- 2) Size badge: Nano 1K-10K, Micro 10K-100K, Macro 100K+ (verified count wins when set)
create or replace function public.creator_tier(n integer) returns text language sql immutable as $$
  select case when n is null or n < 1000 then null when n < 10000 then 'nano' when n < 100000 then 'micro' else 'macro' end
$$;
alter table public.profiles add column if not exists creator_tier text;
alter table public.profiles add column if not exists tier_verified boolean not null default false;

create or replace function public.apps_sync_tier() returns trigger language plpgsql security definer set search_path = public as $$
begin
  update public.profiles set creator_tier = public.creator_tier(coalesce(new.verified_followers, new.followers)),
    tier_verified = new.verified_at is not null
  where id = new.user_id;
  return new;
end $$;
drop trigger if exists apps_sync_tier on public.creator_applications;
create trigger apps_sync_tier after insert or update on public.creator_applications for each row execute function public.apps_sync_tier();

-- profiles: creators must not set their own badge directly
create or replace function public.profiles_tier_guard() returns trigger language plpgsql as $$
begin
  if current_setting('role', true) = 'authenticated' and pg_trigger_depth() = 1 and not public.is_admin() then
    new.creator_tier := old.creator_tier; new.tier_verified := old.tier_verified;
  end if;
  return new;
end $$;
drop trigger if exists profiles_tier_guard on public.profiles;
create trigger profiles_tier_guard before update on public.profiles for each row execute function public.profiles_tier_guard();

-- 3) Notifications: announcements to everyone, or a note to one creator
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles (id) on delete cascade,   -- null = everyone
  title text not null check (char_length(title) between 2 and 120),
  body text not null default '' check (char_length(body) <= 1000),
  link text check (link is null or link ~ '^(https://|/|[a-z0-9_-]+\.html)'),
  kind text not null default 'announcement' check (kind in ('announcement','update','campaign','application')),
  created_at timestamptz not null default now()
);
create index if not exists notifications_recent on public.notifications (created_at desc);
alter table public.notifications enable row level security;
revoke all on public.notifications from anon;
grant select, insert, delete on public.notifications to authenticated;
drop policy if exists notif_read on public.notifications;
create policy notif_read on public.notifications for select using (user_id is null or user_id = auth.uid() or public.is_admin());
drop policy if exists notif_admin_insert on public.notifications;
create policy notif_admin_insert on public.notifications for insert with check (public.is_admin());
drop policy if exists notif_admin_delete on public.notifications;
create policy notif_admin_delete on public.notifications for delete using (public.is_admin());

create table if not exists public.notification_reads (
  user_id uuid not null references public.profiles (id) on delete cascade,
  notification_id uuid not null references public.notifications (id) on delete cascade,
  read_at timestamptz not null default now(),
  primary key (user_id, notification_id)
);
alter table public.notification_reads enable row level security;
revoke all on public.notification_reads from anon;
grant select, insert on public.notification_reads to authenticated;
drop policy if exists nreads_own on public.notification_reads;
create policy nreads_own on public.notification_reads for select using (user_id = auth.uid());
drop policy if exists nreads_own_insert on public.notification_reads;
create policy nreads_own_insert on public.notification_reads for insert with check (user_id = auth.uid());

-- 4) The Onnit Micro-Creator card is replaced by the Grove Creator Application
update public.quests set published = false where slug = 'onnit-micro-creators-january-2027';

-- welcome announcement
insert into public.notifications (title, body, link, kind)
select 'Join the Grove creator pool', 'Apply once and we''ll reach out when a brand has a paid offer that fits you. Nano, micro and macro creators are all welcome.', 'apply.html', 'announcement'
where not exists (select 1 from public.notifications where link = 'apply.html');

select 'ok' as done;
