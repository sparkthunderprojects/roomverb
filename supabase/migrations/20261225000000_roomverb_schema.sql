-- Roomverb: everything lives in its own schema, so it can share a Supabase project (and logins) with other sites.
create schema if not exists roomverb;
grant usage on schema roomverb to anon, authenticated, service_role;

create table roomverb.admins (
  id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table roomverb.banned (
  id uuid primary key references auth.users(id) on delete cascade,
  reason text,
  created_at timestamptz not null default now()
);

-- Public face of a member. No email or phone here.
create table roomverb.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 40),
  created_at timestamptz not null default now()
);

create or replace function roomverb.is_admin() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from roomverb.admins where id = auth.uid()) $$;

create or replace function roomverb.is_banned() returns boolean
language sql stable security definer set search_path = '' as
$$ select exists (select 1 from roomverb.banned where id = auth.uid()) $$;

create table roomverb.rooms (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references roomverb.profiles(id) on delete cascade,
  status text not null default 'live' check (status in ('draft','live','let','removed')),
  title text not null check (char_length(title) between 8 and 90),
  description text not null check (char_length(description) between 40 and 4000),
  advertiser_type text not null check (advertiser_type in ('live_in_landlord','live_out_landlord','flatmate','agent')),
  property_type text not null check (property_type in ('house','flat','studio','other')),
  room_type text not null check (room_type in ('single','double','ensuite','studio')),
  rent_pcm integer not null check (rent_pcm between 50 and 10000),
  deposit integer check (deposit between 0 and 20000),
  bills_included boolean not null default false,
  available_from date not null default current_date,
  preferred_stay_months integer check (preferred_stay_months between 1 and 36),
  town text not null check (char_length(town) between 2 and 60),
  outcode text not null check (outcode ~ '^[A-Z]{1,2}[0-9][A-Z0-9]?$'),
  latitude double precision,
  longitude double precision,
  rooms_in_home integer check (rooms_in_home between 1 and 20),
  people_in_home integer check (people_in_home between 0 and 30),
  furnished boolean not null default true,
  parking boolean not null default false,
  garden boolean not null default false,
  broadband boolean not null default true,
  couples_ok boolean not null default false,
  smoking_ok boolean not null default false,
  pets_considered boolean not null default false,
  has_pets boolean not null default false,
  preferred_occupation text not null default 'any' check (preferred_occupation in ('any','professional','student')),
  preferred_gender text not null default 'any' check (preferred_gender in ('any','female','male')),
  cover_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- a single-sex preference only makes sense where the advertiser shares the home
  constraint gender_only_when_sharing check (preferred_gender = 'any' or advertiser_type in ('live_in_landlord','flatmate'))
);
create index rooms_live_idx on roomverb.rooms (created_at desc) where status = 'live';
create index rooms_geo_idx on roomverb.rooms (latitude, longitude) where status = 'live';
create index rooms_owner_idx on roomverb.rooms (owner_id);

-- Exact address: only the advertiser and admins can read it.
create table roomverb.room_addresses (
  room_id uuid primary key references roomverb.rooms(id) on delete cascade,
  address_line text,
  postcode text not null
);

create table roomverb.room_images (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references roomverb.rooms(id) on delete cascade,
  url text not null check (url ~ '^https://'),
  position integer not null default 0
);
create index room_images_room_idx on roomverb.room_images (room_id, position);

create table roomverb.wanted (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references roomverb.profiles(id) on delete cascade,
  status text not null default 'live' check (status in ('draft','live','found','removed')),
  title text not null check (char_length(title) between 8 and 90),
  about text not null check (char_length(about) between 40 and 3000),
  towns text[] not null check (cardinality(towns) between 1 and 8),
  budget_pcm integer not null check (budget_pcm between 50 and 10000),
  move_from date not null default current_date,
  age integer check (age between 18 and 99),
  occupation text not null default 'professional' check (occupation in ('professional','student','other')),
  couple boolean not null default false,
  smoker boolean not null default false,
  has_pets boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index wanted_live_idx on roomverb.wanted (created_at desc) where status = 'live';

create table roomverb.saved (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  room_id uuid not null references roomverb.rooms(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, room_id)
);

create table roomverb.conversations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid references roomverb.rooms(id) on delete set null,
  wanted_id uuid references roomverb.wanted(id) on delete set null,
  subject text not null,
  starter_id uuid not null references roomverb.profiles(id) on delete cascade,
  recipient_id uuid not null references roomverb.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  starter_read_at timestamptz not null default now(),
  recipient_read_at timestamptz,
  check (starter_id <> recipient_id)
);
create index conversations_starter_idx on roomverb.conversations (starter_id, last_message_at desc);
create index conversations_recipient_idx on roomverb.conversations (recipient_id, last_message_at desc);

create table roomverb.messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references roomverb.conversations(id) on delete cascade,
  sender_id uuid not null references roomverb.profiles(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index messages_conv_idx on roomverb.messages (conversation_id, created_at);
create index messages_sender_idx on roomverb.messages (sender_id, created_at);

create table roomverb.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  room_id uuid references roomverb.rooms(id) on delete cascade,
  wanted_id uuid references roomverb.wanted(id) on delete cascade,
  reason text not null check (char_length(reason) between 5 and 1000),
  resolved boolean not null default false,
  created_at timestamptz not null default now(),
  check (num_nonnulls(room_id, wanted_id) = 1)
);

-- ---------- rules enforced by the database ----------
-- Only an admin can remove an advert or bring a removed one back; owners can't hand adverts to someone else.
create or replace function roomverb.guard_advert() returns trigger
language plpgsql set search_path = '' as $$
begin
  if not roomverb.is_admin() then
    if tg_op = 'INSERT' then
      if new.status = 'removed' then raise exception 'Not allowed'; end if;
      new.created_at := now();
    else
      if old.status = 'removed' or new.status = 'removed' then raise exception 'This advert was removed by Roomverb'; end if;
      new.owner_id := old.owner_id;
      new.created_at := old.created_at;
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger rooms_guard before insert or update on roomverb.rooms for each row execute function roomverb.guard_advert();
create trigger wanted_guard before insert or update on roomverb.wanted for each row execute function roomverb.guard_advert();

create or replace function roomverb.limit_images() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (select count(*) from roomverb.room_images where room_id = new.room_id) >= 10 then
    raise exception 'A room can have up to 10 photos';
  end if;
  return new;
end $$;
create trigger room_images_limit before insert on roomverb.room_images for each row execute function roomverb.limit_images();

-- ---------- row level security ----------
alter table roomverb.admins enable row level security;
alter table roomverb.banned enable row level security;
alter table roomverb.profiles enable row level security;
alter table roomverb.rooms enable row level security;
alter table roomverb.room_addresses enable row level security;
alter table roomverb.room_images enable row level security;
alter table roomverb.wanted enable row level security;
alter table roomverb.saved enable row level security;
alter table roomverb.conversations enable row level security;
alter table roomverb.messages enable row level security;
alter table roomverb.reports enable row level security;

create policy admins_self on roomverb.admins for select to authenticated using (id = auth.uid());
create policy banned_admin on roomverb.banned for all to authenticated using (roomverb.is_admin()) with check (roomverb.is_admin());

create policy profiles_read on roomverb.profiles for select using (true);
create policy profiles_insert on roomverb.profiles for insert to authenticated with check (id = auth.uid());
create policy profiles_update on roomverb.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy rooms_read on roomverb.rooms for select using (status = 'live' or owner_id = auth.uid() or roomverb.is_admin());
create policy rooms_insert on roomverb.rooms for insert to authenticated with check (owner_id = auth.uid() and not roomverb.is_banned());
create policy rooms_update on roomverb.rooms for update to authenticated
  using ((owner_id = auth.uid() and not roomverb.is_banned()) or roomverb.is_admin())
  with check (owner_id = auth.uid() or roomverb.is_admin());
create policy rooms_delete on roomverb.rooms for delete to authenticated using ((owner_id = auth.uid() and status <> 'removed') or roomverb.is_admin());

create policy addresses_owner on roomverb.room_addresses for all to authenticated
  using (exists (select 1 from roomverb.rooms r where r.id = room_id and (r.owner_id = auth.uid() or roomverb.is_admin())))
  with check (exists (select 1 from roomverb.rooms r where r.id = room_id and (r.owner_id = auth.uid() or roomverb.is_admin())));

create policy images_read on roomverb.room_images for select
  using (exists (select 1 from roomverb.rooms r where r.id = room_id));
create policy images_write on roomverb.room_images for all to authenticated
  using (exists (select 1 from roomverb.rooms r where r.id = room_id and (r.owner_id = auth.uid() or roomverb.is_admin())))
  with check (exists (select 1 from roomverb.rooms r where r.id = room_id and (r.owner_id = auth.uid() or roomverb.is_admin())));

create policy wanted_read on roomverb.wanted for select using (status = 'live' or owner_id = auth.uid() or roomverb.is_admin());
create policy wanted_insert on roomverb.wanted for insert to authenticated with check (owner_id = auth.uid() and not roomverb.is_banned());
create policy wanted_update on roomverb.wanted for update to authenticated
  using ((owner_id = auth.uid() and not roomverb.is_banned()) or roomverb.is_admin())
  with check (owner_id = auth.uid() or roomverb.is_admin());
create policy wanted_delete on roomverb.wanted for delete to authenticated using ((owner_id = auth.uid() and status <> 'removed') or roomverb.is_admin());

create policy saved_own on roomverb.saved for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Conversations and messages are read-only to clients; they are written by the functions below.
create policy conversations_read on roomverb.conversations for select to authenticated using (auth.uid() in (starter_id, recipient_id));
create policy messages_read on roomverb.messages for select to authenticated
  using (exists (select 1 from roomverb.conversations c where c.id = conversation_id and auth.uid() in (c.starter_id, c.recipient_id)));

create policy reports_insert on roomverb.reports for insert to authenticated with check (reporter_id = auth.uid() and resolved = false);
create policy reports_admin_read on roomverb.reports for select to authenticated using (roomverb.is_admin());
create policy reports_admin_update on roomverb.reports for update to authenticated using (roomverb.is_admin()) with check (roomverb.is_admin());

-- ---------- messaging ----------
create or replace function roomverb.send_message(p_conversation uuid, p_body text) returns void
language plpgsql security definer set search_path = '' as $$
declare c roomverb.conversations; me uuid := auth.uid();
begin
  if me is null then raise exception 'Please log in'; end if;
  if roomverb.is_banned() then raise exception 'Your account cannot send messages'; end if;
  select * into c from roomverb.conversations where id = p_conversation and me in (starter_id, recipient_id);
  if not found then raise exception 'Conversation not found'; end if;
  if (select count(*) from roomverb.messages where sender_id = me and created_at > now() - interval '1 hour') >= 60 then
    raise exception 'You are sending messages too quickly. Try again later.';
  end if;
  insert into roomverb.messages (conversation_id, sender_id, body) values (c.id, me, btrim(p_body));
  update roomverb.conversations set last_message_at = now(),
    starter_read_at = case when starter_id = me then now() else starter_read_at end,
    recipient_read_at = case when recipient_id = me then now() else recipient_read_at end
  where id = c.id;
end $$;

-- Start (or carry on) a conversation about a live advert. The recipient always comes from the advert.
create or replace function roomverb.contact_advertiser(p_room uuid, p_wanted uuid, p_body text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); other uuid; subj text; cid uuid;
begin
  if me is null then raise exception 'Please log in'; end if;
  if num_nonnulls(p_room, p_wanted) <> 1 then raise exception 'Choose one advert'; end if;
  if not exists (select 1 from roomverb.profiles where id = me) then raise exception 'Set your display name first'; end if;
  if p_room is not null then
    select owner_id, title into other, subj from roomverb.rooms where id = p_room and status = 'live';
  else
    select owner_id, title into other, subj from roomverb.wanted where id = p_wanted and status = 'live';
  end if;
  if other is null then raise exception 'That advert is no longer available'; end if;
  if other = me then raise exception 'This is your own advert'; end if;
  select id into cid from roomverb.conversations
    where starter_id = me and recipient_id = other and room_id is not distinct from p_room and wanted_id is not distinct from p_wanted;
  if cid is null then
    if (select count(*) from roomverb.conversations where starter_id = me and created_at > now() - interval '1 day') >= 20 then
      raise exception 'You have reached today''s limit for new enquiries';
    end if;
    insert into roomverb.conversations (room_id, wanted_id, subject, starter_id, recipient_id)
      values (p_room, p_wanted, subj, me, other) returning id into cid;
  end if;
  perform roomverb.send_message(cid, p_body);
  return cid;
end $$;

create or replace function roomverb.mark_read(p_conversation uuid) returns void
language sql security definer set search_path = '' as $$
  update roomverb.conversations set
    starter_read_at = case when starter_id = auth.uid() then now() else starter_read_at end,
    recipient_read_at = case when recipient_id = auth.uid() then now() else recipient_read_at end
  where id = p_conversation and auth.uid() in (starter_id, recipient_id)
$$;

create or replace function roomverb.unread_count() returns integer
language sql stable security definer set search_path = '' as $$
  select count(*)::int from roomverb.conversations c
  where (c.starter_id = auth.uid() and c.last_message_at > c.starter_read_at)
     or (c.recipient_id = auth.uid() and (c.recipient_read_at is null or c.last_message_at > c.recipient_read_at))
$$;

-- ---------- grants (RLS above decides which rows) ----------
grant select on roomverb.profiles, roomverb.rooms, roomverb.room_images, roomverb.wanted to anon;
grant select, insert, update, delete on roomverb.rooms, roomverb.room_addresses, roomverb.room_images, roomverb.wanted, roomverb.saved, roomverb.banned to authenticated;
grant select, insert, update on roomverb.profiles, roomverb.reports to authenticated;
grant select on roomverb.admins, roomverb.conversations, roomverb.messages to authenticated;
grant all on all tables in schema roomverb to service_role;

revoke execute on all functions in schema roomverb from public;
grant execute on function roomverb.is_admin(), roomverb.is_banned() to anon, authenticated;
grant execute on function roomverb.send_message(uuid, text), roomverb.contact_advertiser(uuid, uuid, text), roomverb.mark_read(uuid), roomverb.unread_count() to authenticated;
