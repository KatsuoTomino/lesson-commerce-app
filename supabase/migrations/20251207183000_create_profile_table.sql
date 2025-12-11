-- Create a table for public profiles
create table if not exists public.profile (
  id uuid not null references auth.users(id) on delete cascade primary key,
  is_subscribed boolean not null default false,
  interval text,
  stripe_customer text,
  stripe_subscription_id text
);

-- Set up Row Level Security (RLS)
-- See https://supabase.com/docs/guides/auth/row-level-security for more details.
alter table public.profile enable row level security;

create policy "Public profiles are viewable by everyone." on public.profile
  for select using (true);

create policy "Users can insert their own profile." on public.profile
  for insert with check ((select auth.uid()) = id);

create policy "Users can update own profile." on public.profile
  for update using ((select auth.uid()) = id);

-- Function to handle new user signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profile (id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

-- Trigger the function every time a user is created
create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();
