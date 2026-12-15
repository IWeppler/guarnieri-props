import { notFound } from "next/navigation";
import { getClientConfig } from "@/lib/config";

export async function requireInquiries() {
  if (!(await getClientConfig(true)).inquiries_enabled) notFound();
}
