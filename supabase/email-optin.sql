-- Opt-in for "new campaign" emails. Off by default; creators turn it on themselves. Safe to run more than once.
alter table public.profiles add column if not exists email_optin boolean not null default false;
alter table public.profiles add column if not exists email_optin_at timestamptz;

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb); o boolean := coalesce((m ->> 'email_optin')::boolean, false);
begin
  insert into public.profiles (id, email, display_name, utm_source, utm_medium, utm_campaign, email_optin, email_optin_at)
  values (new.id, lower(new.email), split_part(new.email, '@', 1),
    nullif(lower(left(m ->> 'utm_source', 60)), ''), nullif(lower(left(m ->> 'utm_medium', 60)), ''), nullif(lower(left(m ->> 'utm_campaign', 80)), ''),
    o, case when o then now() end)
  on conflict (id) do update set email = excluded.email;
  return new;
end $$;

-- record when someone opts in or out
create or replace function public.optin_stamp() returns trigger language plpgsql as $$
begin
  if new.email_optin is distinct from old.email_optin then new.email_optin_at := now(); end if;
  return new;
end $$;
drop trigger if exists profiles_optin_stamp on public.profiles;
create trigger profiles_optin_stamp before update on public.profiles for each row execute function public.optin_stamp();

select count(*) filter (where email_optin) as opted_in, count(*) as creators from public.profiles;

-- Applications no longer ask for a follower count: the team checks it from the profile links.
alter table public.creator_applications alter column followers drop not null;
