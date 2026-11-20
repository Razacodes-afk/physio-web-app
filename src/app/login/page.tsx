import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/auth";
import { hasUser } from "@/server/services/auth";
import { LoginForm } from "@/components/login-form";

export default async function LoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ reason?: string }>;
}) {
  const session = await getServerSession(authOptions);
  if (session?.user?.id) redirect("/dashboard");
  if (!(await hasUser())) redirect("/setup");

  const reason = (await searchParams)?.reason;
  return <LoginForm reason={reason} />;
}
