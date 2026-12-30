"use client";

import { useState } from "react";
import { WhatsAppIcon } from "@/app/components/icons";
import { kinds } from "@/features/catalog/labels";
import { whatsappLink } from "@/lib/whatsapp";

const goals = { vender: "Vender", alquilar: "Alquilar" } as const;
const options = ["casa", "departamento", "ph", "terreno", "quinta", "local", "galpon", "campo"] as const;
const names: Record<(typeof options)[number], string> = {
  casa: "casa", departamento: "departamento", ph: "PH", terreno: "terreno",
  quinta: "casa quinta", local: "local", galpon: "galpón", campo: "campo",
};

/** Arma el mensaje de WhatsApp con los datos que hacen falta para preparar la visita. */
export function AppraisalRequest({ whatsapp }: { whatsapp: string }) {
  const [goal, setGoal] = useState<keyof typeof goals>("vender");
  const [kind, setKind] = useState<(typeof options)[number]>("casa");
  const [zone, setZone] = useState("");
  const [size, setSize] = useState("");
  const message = `Hola, quiero ${goal} mi ${names[kind]}${zone.trim() ? " en " + zone.trim() : ""}${size.trim() ? ", de unos " + size.trim() + " m²" : ""}. ¿Podemos coordinar una tasación?`;

  return (
    <div className="ask" role="group" aria-labelledby="ask-title">
      <h2 id="ask-title">Contanos qué querés tasar</h2>
      <fieldset>
        <legend>Quiero</legend>
        <div className="ask-options">
          {(Object.keys(goals) as (keyof typeof goals)[]).map((key) => (
            <label key={key}><input type="radio" name="goal" checked={goal === key} onChange={() => setGoal(key)} /><span>{goals[key]}</span></label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend>Tipo de propiedad</legend>
        <div className="ask-options">
          {options.map((key) => (
            <label key={key}><input type="radio" name="kind" checked={kind === key} onChange={() => setKind(key)} /><span>{kinds[key]}</span></label>
          ))}
        </div>
      </fieldset>
      <div className="ask-fields">
        <label>Barrio o zona <input value={zone} onChange={(e) => setZone(e.target.value)} maxLength={80} /></label>
        <label>Superficie en m² <input value={size} onChange={(e) => setSize(e.target.value.replace(/[^\d.,]/g, ""))} inputMode="decimal" maxLength={10} /></label>
      </div>
      <p className="ask-message">{message}</p>
      <a className="btn" href={whatsappLink(whatsapp, message)} target="_blank" rel="noopener"><WhatsAppIcon size={18} /> Enviar por WhatsApp</a>
    </div>
  );
}
