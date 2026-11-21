import { notFound } from "next/navigation";
import { PostureForm } from "@/components/posture-form";
import { getPostureById } from "@/server/actions/postures";

export default async function EditPosturePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const posture = await getPostureById(id);
  if (!posture) notFound();
  return <PostureForm posture={posture} />;
}
