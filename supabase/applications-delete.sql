-- Let admins delete creator applications. Safe to run more than once.
grant delete on public.creator_applications to authenticated;
drop policy if exists apps_admin_delete on public.creator_applications;
create policy apps_admin_delete on public.creator_applications for delete using (public.is_admin());
-- a deleted application also clears that creator's badge
create or replace function public.apps_clear_tier() returns trigger language plpgsql security definer set search_path = public as $$
begin update public.profiles set creator_tier = null, tier_verified = false where id = old.user_id; return old; end $$;
drop trigger if exists apps_clear_tier on public.creator_applications;
create trigger apps_clear_tier after delete on public.creator_applications for each row execute function public.apps_clear_tier();
select 'ok' as done;
