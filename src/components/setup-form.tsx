"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { setupAccount } from "@/server/actions/auth";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SetupForm() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    username: "",
    password: "",
    confirmPassword: "",
    businessName: "",
    doctorName: "",
  });
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  function setField(key: keyof typeof form, value: string) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  function onLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setLogo(file);
    if (preview) URL.revokeObjectURL(preview);
    setPreview(file ? URL.createObjectURL(file) : null);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const fd = new FormData();
    fd.append("username", form.username);
    fd.append("password", form.password);
    fd.append("confirmPassword", form.confirmPassword);
    fd.append("businessName", form.businessName);
    fd.append("doctorName", form.doctorName);
    if (logo) fd.append("logo", logo);

    const res = await setupAccount(fd);
    setPending(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.push("/login");
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Set up your clinic</CardTitle>
          <CardDescription>
            Create the first account. This runs once; afterwards you will sign
            in instead.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="error" className="mb-4">
              {error}
            </Alert>
          )}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="username">Username</Label>
              <Input
                id="username"
                name="username"
                autoComplete="username"
                required
                value={form.username}
                onChange={(e) => setField("username", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                required
                value={form.password}
                onChange={(e) => setField("password", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="confirmPassword">Confirm password</Label>
              <Input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                required
                value={form.confirmPassword}
                onChange={(e) =>
                  setField("confirmPassword", e.currentTarget.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="businessName">Business name</Label>
              <Input
                id="businessName"
                name="businessName"
                required
                value={form.businessName}
                onChange={(e) =>
                  setField("businessName", e.currentTarget.value)
                }
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="doctorName">Doctor name</Label>
              <Input
                id="doctorName"
                name="doctorName"
                required
                value={form.doctorName}
                onChange={(e) => setField("doctorName", e.currentTarget.value)}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor="logo">Logo (optional)</Label>
              <Input
                ref={fileRef}
                id="logo"
                name="logo"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onLogoChange}
              />
            </div>
            {preview && (
              // eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo preview
              <img
                src={preview}
                alt="Logo preview"
                className="h-20 w-20 rounded-md border border-border object-cover"
              />
            )}
            <Button type="submit" disabled={pending}>
              {pending ? "Creating account…" : "Create account"}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
