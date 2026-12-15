-- Actualización para instalaciones que ya tienen gp_properties.
alter table public.gp_properties
  add column if not exists garage_spaces smallint
  constraint gp_properties_garage_spaces_check
    check (garage_spaces is null or (garage and garage_spaces between 1 and 99));
