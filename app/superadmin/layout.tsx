import { PanelHeader } from "@/app/components/panel-header";
import { requireStaff } from "@/lib/supabase";

export const metadata = { robots: { index: false, follow: false } };

export default async function PlatformLayout({ children }: LayoutProps<"/superadmin">) {
  await requireStaff("platform");
  return <><PanelHeader title="TerraNova · Superadmin" platform /><main className="shell workspace">{children}</main></>;
}
