import Link from "next/link";
import { logout } from "@/lib/auth-actions";
import { BrandMark } from "./brand-mark";

export function PanelHeader({ title, logoUrl, platform = false, inquiries = false }: {
  title: string;
  logoUrl?: string;
  platform?: boolean;
  inquiries?: boolean;
}) {
  return (
    <header className="site-header">
      <div className="shell toolbar">
        <Link className="wordmark brand-lockup" href={platform ? "/superadmin" : "/dashboard"}>
          {!platform && <BrandMark size={36} src={logoUrl} />}
          {title}
        </Link>
        <nav className="panel-links" aria-label="Panel">
          {platform ? <Link href="/superadmin">Inmobiliarias</Link> : <>
            <Link href="/dashboard">Propiedades</Link>
            {inquiries && <Link href="/dashboard/consultas">Consultas</Link>}
            <Link href="/">Ver sitio</Link>
          </>}
          <form action={logout}><button className="secondary" type="submit">Salir</button></form>
        </nav>
      </div>
    </header>
  );
}
