/** Fotos del sitio que el admin carga desde "Datos del sitio". Sin dependencias del servidor: lo usa también el formulario. */
export const sitePhotos = {
  equipo: { path: "sitio/equipo.webp", tag: "team-photo", width: 1200, height: 800, done: "Foto publicada en Tasaciones." },
  portada: { path: "sitio/portada.webp", tag: "cover-photo", width: 2400, height: 1600, done: "Foto publicada en la portada." },
} as const;

export type SitePhotoKind = keyof typeof sitePhotos;
