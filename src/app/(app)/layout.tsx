import type { ReactNode } from "react";
import { AppShell } from "@/components/navigation/AppShell";
import { requireUser } from "@/lib/auth/require-user";

export default async function AppLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  await requireUser();
  return <AppShell>{children}</AppShell>;
}
