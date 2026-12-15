import { ActionForm } from "@/app/components/action-form";
import { currencyOptions, toOptions } from "@/components/options";
import { SelectField } from "@/components/select-field";
import { PropertyImage } from "./property-image";
import { saveListing } from "./actions";
import { operationLabels, type Listing } from "./data";

export function ListingForm({ property }: { property?: Listing }) {
  return <ActionForm action={saveListing.bind(null, property?.id ?? null)} label="Guardar propiedad">
    {property && <input type="hidden" name="version" value={property.updated_at} />}
    <label>Título<input name="title" defaultValue={property?.title} required minLength={3} maxLength={100} /></label>
    <label>Ubicación<input name="location" defaultValue={property?.location} required minLength={2} maxLength={120} /></label>
    <label>Descripción<textarea name="description" defaultValue={property?.description} rows={5} maxLength={4000} /></label>
    <div className="field-grid">
      <SelectField label="Operación" name="operation" defaultValue={property?.operation ?? "venta"} options={toOptions(operationLabels)} />
      <SelectField label="Moneda" name="currency" defaultValue={property?.currency ?? "USD"} options={currencyOptions} />
      <label>Precio<input name="price" type="number" min="0.01" max="999999999999.99" step="0.01" defaultValue={property?.price ?? ""} placeholder="A consultar" /></label>
    </div>
    {property?.cover_path && <><PropertyImage property={property} /><label className="checkbox"><input type="checkbox" name="remove_cover" /> Quitar la foto actual</label></>}
    <label>Foto de portada<input type="file" name="cover" accept="image/jpeg,image/png,image/webp,image/avif" /><small>JPG, PNG, WebP o AVIF. Hasta 3,5 MB.</small></label>
    <label className="checkbox"><input type="checkbox" name="published" defaultChecked={property?.published} /> Publicar en el catálogo</label>
  </ActionForm>;
}
