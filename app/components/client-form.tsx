import type { ClientConfig } from "@/lib/config";
import { saveClient } from "@/features/clients/actions";
import { ActionForm } from "./action-form";

export function ClientForm({ client }: { client?: ClientConfig }) {
  return <ActionForm action={saveClient.bind(null, client?.id ?? null)} label="Guardar configuración">
    <label>Nombre<input name="name" defaultValue={client?.name} required minLength={2} maxLength={90} /></label>
    <label>Dominio<input name="domain" defaultValue={client?.domain} required maxLength={253} placeholder="inmobiliaria.com.ar" /><small>Usá el mismo dominio que configuraste en Vercel.</small></label>
    <label>Texto del catálogo<input name="tagline" defaultValue={client?.tagline} maxLength={160} /></label>
    <label>Color de marca<input name="color" type="color" defaultValue={client?.color ?? "#194b3f"} /></label>
    <label>URL del logo<input name="logo_url" type="url" defaultValue={client?.logo_url} maxLength={500} placeholder="https://..." /></label>
    <label>WhatsApp<input name="whatsapp" inputMode="numeric" defaultValue={client?.whatsapp} maxLength={15} placeholder="549..." /><small>Incluí el código de país y usá solo números.</small></label>
    <fieldset>
      <legend>Módulos</legend>
      <label className="checkbox"><input type="checkbox" defaultChecked disabled /> Catálogo y gestión de propiedades</label>
      <label className="checkbox"><input type="checkbox" name="inquiries_enabled" defaultChecked={client?.inquiries_enabled} /> Formulario y bandeja de consultas</label>
    </fieldset>
  </ActionForm>;
}
