export const variants = [
  { id: "1", name: "Immersive", note: "Foto enmarcada como en la portada actual, con un título corto y el buscador adentro." },
  { id: "2", name: "Editorial Split", note: "Pliego asimétrico: foto a sangre sobre la derecha y buscador que cruza de la página a la imagen." },
  { id: "3", name: "Search First", note: "Banda bordó de poca altura, sin foto. El buscador y las zonas con propiedades van primero." },
  { id: "4", name: "Architectural Grid", note: "Grilla de plano con líneas de tinta: fotos, título y buscador vertical en proporciones distintas." },
  { id: "5", name: "Featured Property", note: "Buscador arriba y una propiedad publicada como protagonista, con su ficha al lado." },
  { id: "6", name: "Typographic Minimalism", note: "El título ocupa la página, el buscador queda en líneas y la foto es una franja panorámica." },
] as const;

export const devices = [
  { id: "desktop", name: "Desktop", width: 1440, height: 900 },
  { id: "laptop", name: "Laptop", width: 1280, height: 800 },
  { id: "tablet", name: "Tablet", width: 768, height: 1024 },
  { id: "mobile", name: "Mobile", width: 390, height: 844 },
] as const;
