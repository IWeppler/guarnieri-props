/** La ficha puede volver a la búsqueda original incluso si se abre en otra pestaña. */
export function propertyLink(slug: string, returnUrl?: string) {
  return "/propiedades/" + slug + (returnUrl ? "?desde=" + encodeURIComponent(returnUrl) : "");
}
