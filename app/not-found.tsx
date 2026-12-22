import Link from "next/link";
import { BrandMark, BrandName } from "./components/brand-mark";

export default function NotFound() {
  return (
    <main className="site wrap empty-pane">
      <p className="brand brand-lockup"><BrandMark size={48} /> <BrandName name="Guarnieri" /></p>
      <h1>Página no disponible</h1>
      <p className="muted">Puede que la propiedad ya no esté publicada o que el enlace esté mal escrito.</p>
      <Link className="btn" href="/propiedades">Ver propiedades</Link>
      <Link className="btn btn-ghost" href="/">Volver al inicio</Link>
    </main>
  );
}
