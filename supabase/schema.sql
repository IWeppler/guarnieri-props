-- Guarnieri Propiedades: esquema completo.
-- Ejecutar una sola vez en el editor SQL de Supabase.
-- El servidor de Next usa la clave secreta (service_role) para el panel y las métricas.
-- Los visitantes anónimos solo pueden leer la configuración del sitio y las propiedades publicadas.

begin;

-- Cuentas con acceso al panel -------------------------------------------------
create table public.gp_staff (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.gp_staff enable row level security;
revoke all on public.gp_staff from anon, authenticated;

-- Configuración del sitio (una sola fila) -------------------------------------
create table public.gp_settings (
  id smallint primary key default 1 check (id = 1),
  name text not null default 'Guarnieri Propiedades',
  tagline text not null default 'Casas, terrenos y quintas en Marcos Paz y la zona oeste.',
  about text not null default '',
  whatsapp text not null default '541130962075' check (whatsapp ~ '^[0-9]{8,15}$'),
  phone text not null default '11 3096-2075',
  email text not null default '',
  address text not null default 'Balcarce 2080',
  city text not null default 'Marcos Paz, Buenos Aires',
  hours text not null default 'Lunes a viernes de 9 a 18 h · Sábados de 9 a 13 h',
  instagram text not null default 'guarnieripropiedades',
  updated_at timestamptz not null default now()
);
insert into public.gp_settings (id) values (1);
alter table public.gp_settings enable row level security;
revoke all on public.gp_settings from anon, authenticated;
grant select on public.gp_settings to anon;
create policy "Public reads settings" on public.gp_settings for select to anon using (true);

-- Propiedades -----------------------------------------------------------------
create table public.gp_properties (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 110),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90),
  description text not null default '' check (char_length(description) <= 6000),
  operation text not null check (operation in ('venta', 'alquiler', 'temporario')),
  kind text not null check (kind in ('casa', 'departamento', 'ph', 'terreno', 'quinta', 'local', 'galpon', 'campo', 'otro')),
  status text not null default 'disponible' check (status in ('disponible', 'reservada', 'vendida', 'alquilada')),
  location text not null check (char_length(location) between 2 and 120),
  address text not null default '' check (char_length(address) <= 160),
  price numeric(14, 2) check (price > 0),
  currency text not null default 'USD' check (currency in ('USD', 'ARS')),
  rooms smallint check (rooms between 0 and 99),
  bedrooms smallint check (bedrooms between 0 and 99),
  bathrooms smallint check (bathrooms between 0 and 99),
  covered_m2 numeric(10, 2) check (covered_m2 > 0),
  total_m2 numeric(12, 2) check (total_m2 > 0),
  garage boolean not null default false,
  garage_spaces smallint constraint gp_properties_garage_spaces_check
    check (garage_spaces is null or (garage and garage_spaces between 1 and 99)),
  amenities text[] not null default '{}' check (cardinality(amenities) <= 30),
  featured boolean not null default false,
  published boolean not null default false,
  cover_path text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index gp_properties_public_idx on public.gp_properties (featured desc, created_at desc, id) where published;
create index gp_properties_recent_idx on public.gp_properties (created_at desc, id);
create index gp_properties_public_recent_idx on public.gp_properties (created_at desc, id) where published;

-- Slug de la ficha pública (/propiedades/<slug>). Se arma del título al crear la propiedad
-- y no cambia si después se edita el título, para no romper los links ya compartidos.
create extension if not exists unaccent with schema extensions;

create or replace function public.gp_slugify(value text) returns text
language sql stable set search_path = '' as $$
  select coalesce(nullif(trim(both '-' from left(
    regexp_replace(lower(extensions.unaccent(value)), '[^a-z0-9]+', '-', 'g'), 80)), ''), 'propiedad');
$$;

create or replace function public.gp_properties_set_slug() returns trigger
language plpgsql set search_path = '' as $$
declare
  base text;
  candidate text;
  n integer := 1;
begin
  if new.slug is not null and new.slug <> '' then
    return new;
  end if;
  base := public.gp_slugify(new.title);
  candidate := base;
  while exists (select 1 from public.gp_properties where slug = candidate and id <> new.id) loop
    n := n + 1;
    candidate := base || '-' || n;
  end loop;
  new.slug := candidate;
  return new;
end;
$$;
revoke all on function public.gp_slugify(text) from public, anon, authenticated;
revoke all on function public.gp_properties_set_slug() from public, anon, authenticated;
create trigger gp_properties_slug before insert or update of slug on public.gp_properties
  for each row execute function public.gp_properties_set_slug();
alter table public.gp_properties enable row level security;
revoke all on public.gp_properties from anon, authenticated;
grant select on public.gp_properties to anon;
create policy "Public reads published properties" on public.gp_properties
  for select to anon using (published);

create table public.gp_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.gp_properties(id) on delete cascade,
  path text not null unique,
  position smallint not null default 0,
  created_at timestamptz not null default now()
);
create index gp_photos_property_idx on public.gp_photos (property_id, position, created_at);
alter table public.gp_photos enable row level security;
revoke all on public.gp_photos from anon, authenticated;
grant select on public.gp_photos to anon;
create policy "Public reads photos of published properties" on public.gp_photos
  for select to anon using (exists (
    select 1 from public.gp_properties p where p.id = property_id and p.published
  ));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('gp-photos', 'gp-photos', true, 4194304, array['image/jpeg', 'image/webp']);

-- Consultas -------------------------------------------------------------------
create table public.gp_inquiries (
  id uuid primary key default gen_random_uuid(),
  property_id uuid references public.gp_properties(id) on delete set null,
  name text not null check (char_length(name) between 2 and 90),
  email text not null default '' check (char_length(email) <= 254),
  phone text not null default '' check (char_length(phone) <= 40),
  message text not null check (char_length(message) between 5 and 2000),
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index gp_inquiries_created_idx on public.gp_inquiries (created_at desc, id);
create index gp_inquiries_unread_idx on public.gp_inquiries (id) where read_at is null;
alter table public.gp_inquiries enable row level security;
revoke all on public.gp_inquiries from anon, authenticated;

-- Actividad diaria ------------------------------------------------------------
-- Un cron de Vercel escribe acá una vez por día para que Supabase (plan gratuito)
-- no pause el proyecto por inactividad.
create table public.gp_heartbeat (
  id smallint primary key default 1 check (id = 1),
  pinged_at timestamptz not null default now(),
  pings bigint not null default 0
);
insert into public.gp_heartbeat (id) values (1);
alter table public.gp_heartbeat enable row level security;
revoke all on public.gp_heartbeat from anon, authenticated;

create function public.gp_keep_alive() returns jsonb
  language sql security definer set search_path = ''
  as $$
    update public.gp_heartbeat set pinged_at = now(), pings = pings + 1 where id = 1
    returning jsonb_build_object(
      'pinged_at', pinged_at, 'pings', pings,
      'properties', (select count(*) from public.gp_properties)
    );
  $$;
revoke all on function public.gp_keep_alive() from public, anon, authenticated;
grant execute on function public.gp_keep_alive() to service_role;

-- Métricas --------------------------------------------------------------------
-- visitor es un hash diario de IP + navegador: cuenta visitantes únicos sin guardar datos personales.
create table public.gp_events (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('view', 'whatsapp', 'inquiry')),
  path text not null check (char_length(path) <= 300),
  property_id uuid references public.gp_properties(id) on delete set null,
  visitor text not null check (char_length(visitor) <= 64),
  referrer text not null default '' check (char_length(referrer) <= 120),
  device text not null default 'desktop' check (device in ('mobile', 'desktop')),
  created_at timestamptz not null default now()
);
create index gp_events_created_idx on public.gp_events (created_at desc);
create index gp_events_dedupe_idx on public.gp_events (visitor, kind, path, created_at desc);
create index gp_events_property_idx on public.gp_events (property_id) where property_id is not null;
alter table public.gp_events enable row level security;
revoke all on public.gp_events from anon, authenticated;

-- Registra un evento. Ignora la misma vista del mismo visitante durante 30 minutos
-- y limita a 300 eventos por visitante y día.
create function public.gp_track(
  p_kind text, p_path text, p_property uuid, p_visitor text, p_referrer text, p_device text
) returns void
  language plpgsql security definer set search_path = ''
  as $$
  begin
    if p_kind = 'view' and exists (
      select 1 from public.gp_events
      where visitor = p_visitor and kind = 'view' and path = p_path
        and created_at > now() - interval '30 minutes'
    ) then return; end if;
    if (select count(*) from public.gp_events
        where visitor = p_visitor and created_at > now() - interval '1 day') >= 300
      then return; end if;
    insert into public.gp_events (kind, path, property_id, visitor, referrer, device)
    values (p_kind, p_path,
      (select id from public.gp_properties where id = p_property),
      p_visitor, p_referrer, p_device);
  end;
  $$;
revoke all on function public.gp_track(text, text, uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.gp_track(text, text, uuid, text, text, text) to service_role;

-- Resumen para el panel: totales del período, período anterior, serie diaria y rankings.
create function public.gp_metrics(p_days int) returns jsonb
  language sql stable security definer set search_path = ''
  as $$
    with bounds as (
      select (date_trunc('day', now() at time zone 'America/Argentina/Buenos_Aires') - make_interval(days => p_days - 1)) as since_local
    ),
    range as (
      select (since_local at time zone 'America/Argentina/Buenos_Aires') as since,
             ((since_local - make_interval(days => p_days)) at time zone 'America/Argentina/Buenos_Aires') as prev_since
      from bounds
    ),
    cur as (select e.* from public.gp_events e, range r where e.created_at >= r.since),
    prev as (select e.* from public.gp_events e, range r where e.created_at >= r.prev_since and e.created_at < r.since),
    days as (
      select generate_series(b.since_local, b.since_local + make_interval(days => p_days - 1), interval '1 day')::date as day
      from bounds b
    )
    select jsonb_build_object(
      'views', (select count(*) from cur where kind = 'view'),
      'visitors', (select count(distinct visitor) from cur where kind = 'view'),
      'whatsapp', (select count(*) from cur where kind = 'whatsapp'),
      'inquiries', (select count(*) from public.gp_inquiries i, range r where i.created_at >= r.since),
      'prev_views', (select count(*) from prev where kind = 'view'),
      'prev_visitors', (select count(distinct visitor) from prev where kind = 'view'),
      'prev_whatsapp', (select count(*) from prev where kind = 'whatsapp'),
      'prev_inquiries', (select count(*) from public.gp_inquiries i, range r where i.created_at >= r.prev_since and i.created_at < r.since),
      'mobile_share', (select coalesce(round(100.0 * count(*) filter (where device = 'mobile') / nullif(count(*), 0)), 0) from cur where kind = 'view'),
      'daily', (
        select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'views', coalesce(c.views, 0), 'visitors', coalesce(c.visitors, 0)) order by d.day), '[]'::jsonb)
        from days d left join (
          select (created_at at time zone 'America/Argentina/Buenos_Aires')::date as day,
                 count(*) as views, count(distinct visitor) as visitors
          from cur where kind = 'view' group by 1
        ) c on c.day = d.day
      ),
      'top_properties', (
        select coalesce(jsonb_agg(t order by t.views desc, t.whatsapp desc), '[]'::jsonb) from (
          select p.id, p.title, count(*) filter (where e.kind = 'view') as views,
                 count(*) filter (where e.kind = 'whatsapp') as whatsapp
          from cur e join public.gp_properties p on p.id = e.property_id
          group by p.id, p.title order by views desc, whatsapp desc limit 8
        ) t
      ),
      'top_pages', (
        select coalesce(jsonb_agg(t order by t.views desc), '[]'::jsonb) from (
          select path, count(*) as views from cur where kind = 'view'
          group by path order by views desc limit 6
        ) t
      ),
      'referrers', (
        select coalesce(jsonb_agg(t order by t.views desc), '[]'::jsonb) from (
          select case when referrer = '' then 'Directo' else referrer end as source, count(*) as views
          from cur where kind = 'view' group by 1 order by views desc limit 6
        ) t
      )
    );
  $$;
revoke all on function public.gp_metrics(int) from public, anon, authenticated;
grant execute on function public.gp_metrics(int) to service_role;

-- Vistas totales por propiedad, para el listado del panel.
create function public.gp_property_views(p_ids uuid[]) returns table (property_id uuid, views bigint, whatsapp bigint)
  language sql stable security definer set search_path = ''
  as $$
    select property_id, count(*) filter (where kind = 'view'), count(*) filter (where kind = 'whatsapp')
    from public.gp_events where property_id = any(p_ids) group by property_id;
  $$;
revoke all on function public.gp_property_views(uuid[]) from public, anon, authenticated;
grant execute on function public.gp_property_views(uuid[]) to service_role;

commit;
