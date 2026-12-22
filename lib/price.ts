/**
 * Lee un precio escrito a la argentina ("120.000,50") o con punto decimal ("120000.50",
 * como vuelve de la base). Un separador seguido de exactamente tres cifras es de miles.
 */
export function parsePrice(value: unknown) {
  const text = String(value).replace(/\s/g, "");
  if (/^\d{1,3}([.,]\d{3})+$/.test(text)) return Number(text.replace(/[.,]/g, ""));
  return Number(text.includes(",") ? text.replace(/\./g, "").replace(",", ".") : text);
}
