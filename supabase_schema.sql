-- EjderChat Supabase Schema
-- Run this in your Supabase SQL Editor

-- Enable RLS
alter table if exists public.profiles enable row level security;
alter table if exists public.conversations enable row level security;
alter table if exists public.conversation_participants enable row level security;
alter table if exists public.messages enable row level security;

-- Profiles table (extends auth.users)
create table if not exists public.profiles (
  id uuid references auth.users on delete cascade primary key,
  username text unique,
  full_name text,
  avatar_url text,
  status text default '',
  last_seen timestamptz,
  is_online boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- Trigger to create profile on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, username, full_name, is_online)
  values (
    new.id,
    new.raw_user_meta_data->>'username',
    new.raw_user_meta_data->>'full_name',
    false
  );
  return new;
end;
$$ language plpgsql security definer;

create or replace trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Conversations table
create table if not exists public.conversations (
  id uuid default gen_random_uuid() primary key,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  last_message_id uuid,
  last_message_at timestamptz
);

-- Conversation participants
create table if not exists public.conversation_participants (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations on delete cascade not null,
  user_id uuid references public.profiles on delete cascade not null,
  joined_at timestamptz default now(),
  unique(conversation_id, user_id)
);

-- Messages table
create table if not exists public.messages (
  id uuid default gen_random_uuid() primary key,
  conversation_id uuid references public.conversations on delete cascade not null,
  sender_id uuid references public.profiles on delete cascade not null,
  content text not null,
  type text default 'text' check (type in ('text', 'image', 'audio')),
  media_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  is_deleted boolean default false
);

-- Add FK from conversations to messages for last_message
do $$
begin
  if not exists (
    select 1 from information_schema.table_constraints
    where constraint_name = 'conversations_last_message_id_fkey'
  ) then
    alter table public.conversations
    add constraint conversations_last_message_id_fkey
    foreign key (last_message_id) references public.messages(id) on delete set null;
  end if;
end $$;

-- RLS Policies

-- Profiles: users can read all profiles, update own
create policy "Profiles are viewable by everyone" on public.profiles
  for select using (true);

create policy "Users can update own profile" on public.profiles
  for update using (auth.uid() = id);

-- Conversations: participants can view
create policy "Participants can view conversations" on public.conversations
  for select using (
    exists (
      select 1 from public.conversation_participants
      where conversation_id = id and user_id = auth.uid()
    )
  );

-- Conversation participants: viewable by participants
create policy "Participants viewable by members" on public.conversation_participants
  for select using (
    exists (
      select 1 from public.conversation_participants cp
      where cp.conversation_id = conversation_id and cp.user_id = auth.uid()
    )
  );

-- Messages: participants can view, sender can insert
create policy "Messages viewable by participants" on public.messages
  for select using (
    exists (
      select 1 from public.conversation_participants
      where conversation_id = messages.conversation_id and user_id = auth.uid()
    )
  );

create policy "Users can send messages in their conversations" on public.messages
  for insert with check (
    sender_id = auth.uid() and
    exists (
      select 1 from public.conversation_participants
      where conversation_id = messages.conversation_id and user_id = auth.uid()
    )
  );

-- Realtime enable
alter publication supabase_realtime add table public.messages;
alter publication supabase_realtime add table public.conversations;
alter publication supabase_realtime add table public.conversation_participants;
alter publication supabase_realtime add table public.profiles;

-- RPC: get or find direct conversation between two users
create or replace function public.get_direct_conversation(user_a uuid, user_b uuid)
returns table(conversation_id uuid) as $$
begin
  return query
  select cp1.conversation_id
  from public.conversation_participants cp1
  join public.conversation_participants cp2
    on cp1.conversation_id = cp2.conversation_id
  where cp1.user_id = user_a
    and cp2.user_id = user_b
  limit 1;
end;
$$ language plpgsql security definer;

-- Storage bucket for avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

create policy "Avatar uploads" on storage.objects
  for insert with check (bucket_id = 'avatars' and auth.uid() = owner);

create policy "Avatar public read" on storage.objects
  for select using (bucket_id = 'avatars');
