-- Actualización para instalaciones que ya tienen gp_properties: agrega el slug de las fichas.
-- Ejecutar una sola vez en el editor SQL de Supabase, ANTES de publicar la versión que usa /propiedades/<slug>.

begin;

alter table public.gp_properties add column if not exists slug text;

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

drop trigger if exists gp_properties_slug on public.gp_properties;
create trigger gp_properties_slug before insert or update of slug on public.gp_properties
  for each row execute function public.gp_properties_set_slug();

-- Completa las existentes de a una, de la más vieja a la más nueva:
-- si dos tienen el mismo título, la más nueva recibe "-2".
do $$
declare
  item record;
begin
  for item in select id from public.gp_properties where slug is null order by created_at, id loop
    update public.gp_properties set slug = null where id = item.id;
  end loop;
end;
$$;

alter table public.gp_properties alter column slug set not null;
alter table public.gp_properties drop constraint if exists gp_properties_slug_key;
alter table public.gp_properties add constraint gp_properties_slug_key unique (slug);
alter table public.gp_properties drop constraint if exists gp_properties_slug_check;
alter table public.gp_properties add constraint gp_properties_slug_check
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 90);

commit;
