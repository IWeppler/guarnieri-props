import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { LuExternalLink, LuLogOut } from "react-icons/lu";
import { signOut } from "@/lib/admin-auth";
import { adminDb, demoMode, requireAdmin } from "@/lib/supabase";
import { PanelSidebar } from "./panel-nav";
import { SIDEBAR_COOKIE } from "./sidebar-cookie";

export const metadata: Metadata = { title: { default: "Panel", template: "%s | Panel" }, robots: { index: false, follow: false } };

async function unreadCount() {
  if (demoMode) return 2;
  const { count } = await adminDb().from("gp_inquiries").select("id", { count: "exact", head: true }).is("read_at", null);
  return count ?? 0;
}

export default async function PanelLayout({ children }: LayoutProps<"/panel">) {
  const user = await requireAdmin();
  const unread = await unreadCount();
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "1";
  return (
    <div className="panel-app">
      <PanelSidebar unread={unread} initialCollapsed={collapsed} footer={
        <div className="panel-foot">
          <Link href="/" target="_blank" className="foot-link" title="Ver el sitio"><LuExternalLink size={16} aria-hidden="true" /><span className="nav-label">Ver el sitio</span></Link>
          <div className="foot-user">
            <span className="who nav-label" title={user.email}>{user.email}</span>
            <form action={signOut}>
              <button type="submit" className="icon-button" title="Cerrar sesión" aria-label="Cerrar sesión"><LuLogOut size={16} aria-hidden="true" /></button>
            </form>
          </div>
          <a className="credit nav-label" href="https://ignacioweppler.dev" target="_blank" rel="noopener">by Ignacio Weppler</a>
        </div>
      } />
      <main className="panel-main">
        {demoMode && <p className="demo-bar">Modo demostración con datos de ejemplo. Los cambios no se guardan.</p>}
        {children}
      </main>
    </div>
  );
}
