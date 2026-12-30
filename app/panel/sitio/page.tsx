import { ActionForm } from "@/app/components/action-form";
import { saveSettings } from "@/features/contact/actions";
import { SitePhotoForm } from "@/features/contact/site-photo-form";
import { getSitePhoto } from "@/features/contact/site-photos";
import { getSettings } from "@/lib/site";
import { requireAdmin } from "@/lib/supabase";

export const metadata = { title: "Datos del sitio" };

export default async function SiteSettings() {
  await requireAdmin();
  const [s, coverPhoto, mobileCoverPhoto, teamPhoto] = await Promise.all([
    getSettings(), getSitePhoto("portada"), getSitePhoto("portada-mobile"), getSitePhoto("equipo"),
  ]);
  return (
    <>
      <div className="page-head"><h1>Datos del sitio</h1></div>
      <p className="muted intro-text">Estos datos aparecen en la portada, el pie de página y los botones de contacto.</p>
      <ActionForm action={saveSettings} label="Guardar datos" className="form property-form">
        <section className="form-block">
          <h2>Inmobiliaria</h2>
          <label>Nombre<input name="name" defaultValue={s.name} required maxLength={90} /></label>
          <label>Frase corta <small>Aparece en el pie y en Google</small><input name="tagline" defaultValue={s.tagline} maxLength={200} /></label>
          <label>Quiénes somos <small>Contá quién atiende las consultas. Se muestra junto a los datos de contacto.</small><textarea name="about" defaultValue={s.about} rows={4} maxLength={2000} /></label>
        </section>
        <section className="form-block">
          <h2>Contacto</h2>
          <div className="field-grid two">
            <label>WhatsApp <small>Con 54, sin espacios: 541130962075</small><input name="whatsapp" defaultValue={s.whatsapp} required inputMode="numeric" maxLength={20} /></label>
            <label>Teléfono como se muestra<input name="phone" defaultValue={s.phone} maxLength={40} /></label>
            <label>Correo<input name="email" type="email" defaultValue={s.email} maxLength={254} /></label>
            <label>Instagram <small>Usuario, sin @</small><input name="instagram" defaultValue={s.instagram} maxLength={60} /></label>
          </div>
        </section>
        <section className="form-block">
          <h2>Oficina</h2>
          <div className="field-grid two">
            <label>Dirección<input name="address" defaultValue={s.address} maxLength={120} /></label>
            <label>Localidad<input name="city" defaultValue={s.city} maxLength={120} /></label>
          </div>
          <label>Horario de atención<input name="hours" defaultValue={s.hours} maxLength={160} /></label>
        </section>
      </ActionForm>
      <SitePhotoForm kind="portada" src={coverPhoto} title="Foto de portada"
        hint="Es la foto grande de arriba de todo en la página de inicio. Si no cargás una, se usa la de la primera propiedad destacada." />
      <SitePhotoForm kind="portada-mobile" src={mobileCoverPhoto} title="Foto de portada para celulares"
        hint="Se muestra en el inicio en pantallas de hasta 820 px. Si no cargás una, se muestra la portada habitual." />
      <SitePhotoForm kind="equipo" src={teamPhoto} title="Foto del equipo o del local" hint="Se publica en Tasaciones." />
    </>
  );
}
