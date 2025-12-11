-- Backfill profiles for users who were created when the trigger was broken
-- This ensures all users have a corresponding profile record

insert into public.profile (id)
select id from auth.users
where id not in (select id from public.profile);

-- Confirmation (optional, just for logging if run manually)
do $$
declare
  count int;
begin
  select count(*) into count from public.profile;
  raise notice 'Current profile count: %', count;
end;
$$;
