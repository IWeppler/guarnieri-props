begin;

create table public.lite_platform_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.lite_platform_admins enable row level security;
revoke all on public.lite_platform_admins from anon, authenticated;
grant select on public.lite_platform_admins to authenticated;
create policy "Admins identify their own membership" on public.lite_platform_admins
  for select to authenticated using (user_id = (select auth.uid()));

create table public.lite_clients (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 90),
  domain text not null unique,
  tagline text not null default '',
  color text not null default '#194b3f' check (color ~ '^#[0-9a-fA-F]{6}$'),
  logo_url text not null default '',
  whatsapp text not null default '' check (whatsapp ~ '^([0-9]{8,15})?$'),
  inquiries_enabled boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.lite_clients enable row level security;
revoke all on public.lite_clients from anon, authenticated;
grant select, insert, update on public.lite_clients to authenticated;
create policy "Platform admins manage clients" on public.lite_clients
  for all to authenticated
  using (exists (select 1 from public.lite_platform_admins where user_id = (select auth.uid())))
  with check (exists (select 1 from public.lite_platform_admins where user_id = (select auth.uid())));

create function public.lite_client_config(client_id uuid) returns jsonb
  language sql stable security definer set search_path = ''
  as $$
    select jsonb_build_object(
      'id', id, 'name', name, 'domain', domain, 'tagline', tagline,
      'color', color, 'logo_url', logo_url, 'whatsapp', whatsapp,
      'inquiries_enabled', inquiries_enabled
    )
    from public.lite_clients where id = client_id;
  $$;
revoke all on function public.lite_client_config(uuid) from public, anon, authenticated;
grant execute on function public.lite_client_config(uuid) to anon, authenticated;

commit;
