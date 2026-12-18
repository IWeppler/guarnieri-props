import Link from "next/link";
import { notFound } from "next/navigation";
import { ActionForm } from "@/app/components/action-form";
import { getPropertyViews } from "@/features/analytics/data";
import { deleteProperty } from "@/features/catalog/actions";
import { getAdminProperty } from "@/features/catalog/data";
import { PropertyForm } from "@/features/catalog/property-form";
import { requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Editar propiedad" };

export default async function EditProperty({ params }: PageProps<"/panel/propiedades/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const property = await getAdminProperty(id);
  if (!property) notFound();
  const stats = (await getPropertyViews([id])).get(id);

  return (
    <>
      <Link href="/panel/propiedades" className="back">Propiedades</Link>
      <div className="page-head">
        <h1>{property.title}</h1>
        {property.published && <Link href={"/propiedades/" + property.slug} target="_blank" className="text-link">Ver en el sitio</Link>}
      </div>
      <p className="muted edit-stats">{stats?.views ?? 0} visitas y {stats?.whatsapp ?? 0} clics en WhatsApp desde que se publicó.</p>
      <PropertyForm id={id} property={property} />
      <details className="pane danger-zone">
        <summary>Eliminar esta propiedad</summary>
        <p>Se borran la ficha y sus fotos. Si solo querés sacarla del sitio, desmarcá “Publicar en el sitio” o marcala como vendida.</p>
        <ActionForm action={deleteProperty.bind(null, id)} label="Eliminar definitivamente" className="form danger">
          <label className="checkbox"><input type="checkbox" name="confirm" required /> Entiendo que no se puede deshacer</label>
        </ActionForm>
      </details>
    </>
  );
}
