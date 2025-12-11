-- Fix for "Database error saving new user"
-- Ensures the trigger function runs with correct search_path, permissions, and handles duplicates

-- Grant necessary permissions just in case (safe to run)
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.profile TO postgres, service_role;

-- Recreate the function with ON CONFLICT DO NOTHING
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profile (id)
  values (new.id)
  on conflict (id) do nothing; -- Prevent error if profile already exists
  return new;
end;
$$ language plpgsql security definer set search_path = public;

-- Recreate trigger to ensure it's linked correctly
drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
