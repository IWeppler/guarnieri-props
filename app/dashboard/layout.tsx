import { PanelHeader } from "@/app/components/panel-header";
import { getClientConfig } from "@/lib/config";
import { requireStaff } from "@/lib/supabase";

export const metadata = { robots: { index: false, follow: false } };

export default async function DashboardLayout({ children }: LayoutProps<"/dashboard">) {
  await requireStaff("customer");
  const config = await getClientConfig(true);
  return <><PanelHeader title={config.name} logoUrl={config.logo_url} inquiries={config.inquiries_enabled} /><main className="shell workspace">{children}</main></>;
}
