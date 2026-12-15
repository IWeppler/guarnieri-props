begin;

create table public.lite_staff (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.lite_staff enable row level security;
revoke all on public.lite_staff from anon, authenticated;
grant select on public.lite_staff to authenticated;
create policy "Staff identify their own membership" on public.lite_staff
  for select to authenticated using (user_id = (select auth.uid()));

create table public.lite_properties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 100),
  description text not null default '' check (char_length(description) <= 4000),
  location text not null check (char_length(location) between 2 and 120),
  operation text not null check (operation in ('venta', 'alquiler')),
  price numeric(14, 2) check (price > 0),
  currency text not null default 'USD' check (currency in ('USD', 'ARS')),
  published boolean not null default false,
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index lite_properties_public_idx on public.lite_properties (created_at desc, id)
  where published;
alter table public.lite_properties enable row level security;
revoke all on public.lite_properties from anon, authenticated;
grant select on public.lite_properties to anon, authenticated, service_role;
grant insert, update on public.lite_properties to authenticated;
create policy "Visitors read published properties" on public.lite_properties
  for select to anon, authenticated using (published);
create policy "Staff manage properties" on public.lite_properties
  for all to authenticated
  using (exists (select 1 from public.lite_staff where user_id = (select auth.uid())))
  with check (exists (select 1 from public.lite_staff where user_id = (select auth.uid())));

create table public.lite_inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.lite_properties(id),
  name text not null check (char_length(name) between 2 and 90),
  email text not null check (char_length(email) <= 254),
  message text not null check (char_length(message) between 5 and 1500),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index lite_inquiries_created_idx on public.lite_inquiries (created_at desc, id);
alter table public.lite_inquiries enable row level security;
revoke all on public.lite_inquiries from anon, authenticated;
grant select, insert, update on public.lite_inquiries to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('lite-property-media', 'lite-property-media', true, 3670016,
  array['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

create policy "Staff manage listing media" on storage.objects
  for all to authenticated
  using (bucket_id = 'lite-property-media' and exists (
    select 1 from public.lite_staff where user_id = (select auth.uid())
  ))
  with check (bucket_id = 'lite-property-media' and exists (
    select 1 from public.lite_staff where user_id = (select auth.uid())
  ));

create index lite_inquiries_email_created_idx on public.lite_inquiries (lower(email), created_at desc);

create function public.lite_submit_inquiry(
  listing_id uuid, sender_name text, sender_email text, sender_message text
) returns boolean
  language plpgsql security definer set search_path = ''
  as $$
  begin
    perform pg_advisory_xact_lock(hashtextextended(lower(sender_email), 19));
    if (select count(*) from public.lite_inquiries
        where lower(email) = lower(sender_email) and created_at >= now() - interval '1 hour') >= 5
      then return false;
    end if;

    perform 1 from public.lite_properties where id = listing_id and published for share;
    if not found then return false;
    end if;

    insert into public.lite_inquiries (property_id, name, email, message)
    values (listing_id, sender_name, sender_email, sender_message);
    return true;
  end;
  $$;
revoke all on function public.lite_submit_inquiry(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.lite_submit_inquiry(uuid, text, text, text) to service_role;

commit;
