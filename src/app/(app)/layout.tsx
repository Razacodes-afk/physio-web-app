import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { hasUser } from "@/server/services/auth";
import { getSettings } from "@/server/services/settings";
import { AppShell } from "@/components/app-shell";

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login");

  if (!(await hasUser())) redirect("/setup");

  const settings = await getSettings();

  return (
    <AppShell
      businessName={settings.businessName}
      logoPath={settings.logoPath}
      username={session.user.username ?? session.user.name ?? ""}
    >
      {children}
    </AppShell>
  );
}
