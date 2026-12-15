import { ActionForm } from "@/app/components/action-form";
import { sendInquiry } from "./actions";

export function InquiryForm({ propertyId }: { propertyId: string }) {
  return (
    <ActionForm action={sendInquiry.bind(null, propertyId)} label="Enviar consulta">
      <label>Nombre<input name="name" autoComplete="name" required maxLength={90} /></label>
      <label>Correo electrónico<input name="email" type="email" autoComplete="email" required maxLength={254} /></label>
      <label className="honeypot" aria-hidden="true">Sitio web<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label>Mensaje<textarea name="message" required minLength={5} maxLength={1500} rows={4} /></label>
    </ActionForm>
  );
}
