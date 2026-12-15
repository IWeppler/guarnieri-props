import { ActionForm } from "@/app/components/action-form";
import { sendInquiry } from "./actions";

export function InquiryForm({ propertyId = null, message = "" }: { propertyId?: string | null; message?: string }) {
  return (
    <ActionForm action={sendInquiry.bind(null, propertyId)} label="Enviar consulta" className="form inquiry">
      <label>Nombre<input name="name" autoComplete="name" required minLength={2} maxLength={90} /></label>
      <fieldset className="contact-methods">
        <legend>Completá al menos uno de estos datos para que podamos responderte.</legend>
        <div className="field-grid two">
          <label>Teléfono<input name="phone" type="tel" autoComplete="tel" maxLength={40} /></label>
          <label>Correo<input name="email" type="email" autoComplete="email" maxLength={254} /></label>
        </div>
      </fieldset>
      <label className="honeypot" aria-hidden="true">Sitio web<input name="website" tabIndex={-1} autoComplete="off" /></label>
      <label>Mensaje<textarea name="message" required minLength={5} maxLength={2000} rows={4} defaultValue={message} /></label>
    </ActionForm>
  );
}
