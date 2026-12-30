-- Actualización para instalaciones existentes. Ejecutar cada sentencia por separado.
-- CONCURRENTLY permite que el sitio siga escribiendo mientras se crean los índices.
create index concurrently if not exists gp_properties_recent_idx
  on public.gp_properties (created_at desc, id);

create index concurrently if not exists gp_properties_public_recent_idx
  on public.gp_properties (created_at desc, id) where published;

create index concurrently if not exists gp_events_property_idx
  on public.gp_events (property_id) where property_id is not null;

create index concurrently if not exists gp_inquiries_unread_idx
  on public.gp_inquiries (id) where read_at is null;
