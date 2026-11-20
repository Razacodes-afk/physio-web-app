import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { hasUser } from "@/server/services/auth";
import { SetupForm } from "@/components/setup-form";

export default async function SetupPage() {
  if (await hasUser()) redirect("/login");

  const session = await getServerSession(authOptions);
  if (session?.user?.id) redirect("/dashboard");

  return <SetupForm />;
}
