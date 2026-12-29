-- 2027 campaigns nudge: shows in every creator's notification bell with an "Apply now" button
insert into public.notifications (title, body, link, kind)
select 'Get first dibs on 2027 campaigns 🌱',
       'New paid campaigns are coming in early 2027, and some will be for specific creator sizes: nano, micro or macro. Apply to the Grove creator pool so we know your size and can let you know first when a campaign fits you. It''s free and takes about 3 minutes.',
       '/apply', 'campaign'
where not exists (select 1 from public.notifications where title = 'Get first dibs on 2027 campaigns 🌱');
select title, link, kind, created_at from public.notifications order by created_at desc limit 3;
