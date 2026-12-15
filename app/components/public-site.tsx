import type { CSSProperties, ReactNode } from "react";
import Link from "next/link";
import type { ClientConfig } from "@/lib/config";

export function PublicSite({ config, children }: { config: ClientConfig; children: ReactNode }) {
  const colors = { "--brand": config.color } as CSSProperties;
  return (
    <div className="public-site" style={colors}>
      <header className="site-header">
        <div className="shell toolbar">
          <Link href="/" className="wordmark">
            {config.logo_url && <img className="brand-logo" src={config.logo_url} alt="" width={38} height={38} />}
            {config.name}
          </Link>
          {config.whatsapp && <a href={"https://wa.me/" + config.whatsapp} className="quiet-link" target="_blank" rel="noopener">WhatsApp</a>}
        </div>
      </header>
      <main className="shell">{children}</main>
      <footer className="shell site-footer">
        <span>{config.name}</span>
        <Link href="/login">Acceso al panel</Link>
      </footer>
    </div>
  );
}
