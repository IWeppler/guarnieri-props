import { ActionForm } from "@/app/components/action-form";
import { currencyOptions, toOptions } from "@/components/options";
import { SelectField } from "@/components/select-field";
import { env } from "@/lib/config";
import { demoMode } from "@/lib/supabase";
import { saveProperty } from "./actions";
import { sizedPhoto } from "@/lib/photo-sizes";
import { kinds, operations, photoUrl, statuses, type Property } from "./data";
import { PhotoManager } from "./photo-manager";


export function PropertyForm({ id, property }: { id: string; property?: Property }) {
  const publicBase = demoMode ? "" : new URL("/storage/v1/object/public/gp-photos/", env("NEXT_PUBLIC_SUPABASE_URL")).href;
  const photos = property?.gp_photos.map((p) => ({ path: p.path, url: sizedPhoto(photoUrl(p.path), 640) })) ?? [];
  return (
    <ActionForm action={saveProperty.bind(null, id, !property)} label={property ? "Guardar cambios" : "Crear propiedad"} className="form property-form">
      {property && <input type="hidden" name="version" value={property.updated_at} />}

      <section className="form-block">
        <h2>Datos principales</h2>
        <label>Título<input name="title" defaultValue={property?.title} required minLength={3} maxLength={110}
          placeholder="Casa de 3 dormitorios con parque" /></label>
        <div className="field-grid">
          <SelectField label="Operación" name="operation" defaultValue={property?.operation ?? "venta"} options={toOptions(operations)} />
          <SelectField label="Tipo" name="kind" defaultValue={property?.kind ?? "casa"} options={toOptions(kinds)} />
          <SelectField label="Estado" name="status" defaultValue={property?.status ?? "disponible"} options={toOptions(statuses)} />
        </div>
        <div className="field-grid two">
          <label>Localidad o barrio<input name="location" defaultValue={property?.location ?? "Marcos Paz"} required maxLength={120} /></label>
          <label>Dirección <small>(opcional, no se muestra si la dejás vacía)</small><input name="address" defaultValue={property?.address} maxLength={160} /></label>
        </div>
        <div className="field-grid price-grid">
          <SelectField label="Moneda" name="currency" defaultValue={property?.currency ?? "USD"} options={currencyOptions} />
          <label>Precio <small>(vacío = “Consultar precio”)</small><input name="price" inputMode="decimal" defaultValue={property?.price ?? ""} placeholder="Ej. 120000" /></label>
        </div>
      </section>

      <section className="form-block">
        <h2>Características</h2>
        <div className="field-grid five">
          <label>Ambientes<input name="rooms" type="number" min={0} max={99} defaultValue={property?.rooms ?? ""} /></label>
          <label>Dormitorios<input name="bedrooms" type="number" min={0} max={99} defaultValue={property?.bedrooms ?? ""} /></label>
          <label>Baños<input name="bathrooms" type="number" min={0} max={99} defaultValue={property?.bathrooms ?? ""} /></label>
          <label>m² cubiertos<input name="covered_m2" type="number" min={1} step="any" defaultValue={property?.covered_m2 ?? ""} /></label>
          <label>m² totales<input name="total_m2" type="number" min={1} step="any" defaultValue={property?.total_m2 ?? ""} /></label>
        </div>
        <div className="field-grid two">
          <label className="checkbox"><input type="checkbox" name="garage" defaultChecked={property?.garage} /> Tiene cochera</label>
          <label>Capacidad de cochera <small>Vehículos. Dejá el campo vacío si no sabés la capacidad.</small>
            <input name="garage_spaces" type="number" min={1} max={99} defaultValue={property?.garage_spaces ?? ""} />
          </label>
        </div>
        {property?.garage_spaces != null && <input type="hidden" name="garage_capacity_recorded" value="1" />}
        <label>Comodidades <small>Separadas por coma</small>
          <input name="amenities" defaultValue={property?.amenities.join(", ")} placeholder="Pileta, Parrilla, Quincho, Calefacción" /></label>
        <label>Descripción<textarea name="description" defaultValue={property?.description} rows={7} maxLength={6000} /></label>
      </section>

      <section className="form-block">
        <PhotoManager propertyId={id} initial={photos} publicBase={publicBase} />
      </section>

      <section className="form-block">
        <h2>Publicación</h2>
        <label className="checkbox"><input type="checkbox" name="published" defaultChecked={property?.published ?? true} /> Publicar en el sitio</label>
        <label className="checkbox"><input type="checkbox" name="featured" defaultChecked={property?.featured} /> Destacar en la portada</label>
      </section>
    </ActionForm>
  );
}
