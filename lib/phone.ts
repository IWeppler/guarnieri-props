/** Arma el número para wa.me a partir de un teléfono argentino escrito como venga. */
export function phoneToWhatsapp(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^00/, "");
  if (digits.startsWith("54")) return digits;
  let local = digits.replace(/^0/, "");
  // Con el 15 de celular son 12 cifras: se saca el que sigue al código de área.
  if (local.length === 12) local = local.replace(/^(11|\d{3}|\d{4})15/, "$1");
  // "15 xxxx-xxxx" sin código de área: se asume Buenos Aires (11).
  else if (local.length === 10 && local.startsWith("15")) local = "11" + local.slice(2);
  return "549" + local;
}
