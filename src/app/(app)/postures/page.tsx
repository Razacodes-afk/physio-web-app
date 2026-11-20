import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export default function PosturesPage() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Postures</CardTitle>
        <CardDescription>Posture library placeholder.</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">
          The posture library arrives in a later milestone.
        </p>
      </CardContent>
    </Card>
  );
}
