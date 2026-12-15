/** La ficha puede volver a la búsqueda original incluso si se abre en otra pestaña. */
export function propertyLink(id: string, returnUrl?: string) {
  return "/propiedades/" + id + (returnUrl ? "?desde=" + encodeURIComponent(returnUrl) : "");
}
