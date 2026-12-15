-- Onnit: tier tags, and a "Coming soon" Micro-Creator campaign for January 2027 (no rewards shown)
update public.quests set details = coalesce(details, '{}'::jsonb) || '{"tier": "Nano creators · 1K–10K followers"}'::jsonb
where slug = 'onnit-december-2026';

insert into public.quests (slug, brand_id, title, summary, brief, rules, cover_url, hashtags, platforms, start_at, end_at, published, max_videos_per_creator, details)
select 'onnit-micro-creators-january-2027', q.brand_id, 'Onnit Micro-Creator Program',
  'For creators with 10K–100K followers. Apply to make content with Onnit, your AI helper on Telegram and WhatsApp.',
  '', '', q.cover_url, '{}', q.platforms,
  '2027-01-01T00:00:00+08:00', '2027-01-31T23:59:00+08:00', true, 100,
  jsonb_build_object('coming_soon', true, 'tier', 'Micro creators · 10K–100K followers')
from public.quests q where q.slug = 'onnit-december-2026'
on conflict (slug) do update set details = public.quests.details || excluded.details;

select slug, title, published, details ->> 'tier' as tier, details ->> 'coming_soon' as coming_soon from public.quests where brand_id = (select brand_id from public.quests where slug = 'onnit-december-2026');
