"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { updateSettingsAction, updateLogo } from "@/server/actions/settings";
import {
  changePasswordAction,
  updateUsernameAction,
} from "@/server/actions/auth";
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
import { Select } from "@/components/ui/select";
import { Tabs } from "@/components/ui/tabs";
import { useAutoDismiss } from "@/lib/use-auto-dismiss";

export interface SettingsFormProps {
  settings: {
    businessName: string;
    doctorName: string;
    qualifications: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    website: string;
    socialLinks: string;
    logoPath: string;
    sessionPrice: number;
    currency: string;
    discountType: "cash" | "percentage";
    printTagline: string;
    printFooterText: string;
    showQrOnPrint: boolean;
  };
}

type MainForm = {
  businessName: string;
  doctorName: string;
  qualifications: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  website: string;
  socialLinks: string;
  logoPath: string;
  sessionPrice: number;
  currency: string;
  discountType: "cash" | "percentage";
  printTagline: string;
  printFooterText: string;
  showQrOnPrint: boolean;
};

type AccountForm = {
  newUsername: string;
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
};

type Message = { kind: "ok" | "error"; text: string };

const CURRENCIES = ["PKR", "USD", "EUR", "GBP", "AED"] as const;

export function SettingsForm({ settings }: SettingsFormProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"business" | "pricing" | "print" | "account">(
    "business",
  );
  const [main, setMain] = useState<MainForm>(settings as MainForm);
  const [account, setAccount] = useState<AccountForm>({
    newUsername: "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const logoRef = useRef<HTMLInputElement>(null);

  const [mainPending, setMainPending] = useState(false);
  const [logoPending, setLogoPending] = useState(false);
  const [accountPending, setAccountPending] = useState(false);

  const [mainMessage, setMainMessage] = useState<Message | null>(null);
  const [logoMessage, setLogoMessage] = useState<Message | null>(null);
  const [accountMessage, setAccountMessage] = useState<Message | null>(null);

  useAutoDismiss(mainMessage, () => setMainMessage(null));
  useAutoDismiss(logoMessage, () => setLogoMessage(null));
  useAutoDismiss(accountMessage, () => setAccountMessage(null));

  function setField<K extends keyof MainForm>(key: K, value: MainForm[K]) {
    setMain((m) => ({ ...m, [key]: value }));
  }

  function setAccountField<K extends keyof AccountForm>(
    key: K,
    value: AccountForm[K],
  ) {
    setAccount((a) => ({ ...a, [key]: value }));
  }

  async function onLogoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoPreview(file ? URL.createObjectURL(file) : null);
    if (!file) return;
    setLogoPending(true);
    setLogoMessage(null);
    const fd = new FormData();
    fd.append("logo", file);
    try {
      const res = await updateLogo(fd);
      setLogoPending(false);
      if (res.ok) {
        setLogoMessage({ kind: "ok", text: "Logo uploaded." });
        const saved = res.data as { logoPath?: string } | undefined;
        if (saved?.logoPath) {
          const logoPath = saved.logoPath;
          setMain((m) => ({ ...m, logoPath }));
          setLogoPreview(null);
          if (logoRef.current) logoRef.current.value = "";
        }
      } else {
        setLogoMessage({ kind: "error", text: res.error });
      }
    } catch {
      setLogoPending(false);
      setLogoMessage({
        kind: "error",
        text: "Logo upload failed. Please try again.",
      });
    }
  }

  async function handleMainSubmit(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();
    setMainPending(true);
    setMainMessage(null);
    const fd = new FormData();
    fd.append("businessName", main.businessName);
    fd.append("doctorName", main.doctorName);
    fd.append("qualifications", main.qualifications);
    fd.append("phone", main.phone);
    fd.append("whatsapp", main.whatsapp);
    fd.append("email", main.email);
    fd.append("address", main.address);
    fd.append("website", main.website);
    fd.append("socialLinks", main.socialLinks);
    fd.append("logoPath", main.logoPath);
    fd.append("sessionPrice", String(main.sessionPrice));
    fd.append("currency", main.currency);
    fd.append("discountType", main.discountType);
    fd.append("printTagline", main.printTagline);
    fd.append("printFooterText", main.printFooterText);
    if (main.showQrOnPrint) fd.append("showQrOnPrint", "true");
    const res = await updateSettingsAction(fd);
    setMainPending(false);
    setMainMessage(
      res.ok
        ? { kind: "ok", text: "Settings saved." }
        : { kind: "error", text: res.error },
    );
  }

  async function handleAccountSubmit(
    e: React.FormEvent<HTMLFormElement>,
  ) {
    e.preventDefault();
    const wantsUsername = account.newUsername.trim().length > 0;
    const wantsPassword =
      account.newPassword.length > 0 || account.confirmPassword.length > 0;

    if (!wantsUsername && !wantsPassword) {
      setAccountMessage({
        kind: "error",
        text: "Enter a new username or a new password.",
      });
      return;
    }

    setAccountPending(true);
    setAccountMessage(null);
    const updated: string[] = [];

    if (wantsUsername) {
      const fd = new FormData();
      fd.append("newUsername", account.newUsername.trim());
      fd.append("currentPassword", account.currentPassword);
      const res = await updateUsernameAction(fd);
      if (!res.ok) {
        setAccountPending(false);
        setAccountMessage({ kind: "error", text: res.error });
        return;
      }
      updated.push("Username");
    }

    if (wantsPassword) {
      const fd = new FormData();
      fd.append("currentPassword", account.currentPassword);
      fd.append("newPassword", account.newPassword);
      fd.append("confirmPassword", account.confirmPassword);
      const res = await changePasswordAction(fd);
      if (!res.ok) {
        setAccountPending(false);
        setAccountMessage({ kind: "error", text: res.error });
        return;
      }
      updated.push("Password");
    }

    setAccountPending(false);
    setAccountMessage({
      kind: "ok",
      text: `${updated.join(" and ")} updated.`,
    });
    setAccount({
      newUsername: "",
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    if (wantsUsername) router.refresh();
  }

  function messageBox(message: Message | null) {
    if (!message) return null;
    return (
      <Alert
        variant={message.kind === "ok" ? "success" : "error"}
        className="mb-4"
      >
        {message.text}
      </Alert>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Clinic settings</CardTitle>
        <CardDescription>
          Business details, pricing, print layout and account settings.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {messageBox(mainMessage)}
        <Tabs
          tabs={[
            { value: "business", label: "Business" },
            { value: "pricing", label: "Pricing" },
            { value: "print", label: "Print" },
            { value: "account", label: "Account" },
          ]}
          value={tab}
          onChange={(v) => setTab(v as typeof tab)}
          className="mb-4"
        />
        {tab === "account" ? (
          <>
            {messageBox(accountMessage)}
            <form
              onSubmit={handleAccountSubmit}
              className="grid gap-4 md:grid-cols-2"
            >
              <div className="flex flex-col gap-2">
                <Label htmlFor="currentPassword">Current password</Label>
                <Input
                  id="currentPassword"
                  name="currentPassword"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={account.currentPassword}
                  onChange={(e) =>
                    setAccountField("currentPassword", e.currentTarget.value)
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="newUsername">New username (optional)</Label>
                <Input
                  id="newUsername"
                  name="newUsername"
                  autoComplete="username"
                  minLength={3}
                  placeholder="Leave blank to keep current"
                  value={account.newUsername}
                  onChange={(e) =>
                    setAccountField("newUsername", e.currentTarget.value)
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="newPassword">New password (optional)</Label>
                <Input
                  id="newPassword"
                  name="newPassword"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  placeholder="Leave blank to keep current"
                  value={account.newPassword}
                  onChange={(e) =>
                    setAccountField("newPassword", e.currentTarget.value)
                  }
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="confirmPassword">Confirm new password</Label>
                <Input
                  id="confirmPassword"
                  name="confirmPassword"
                  type="password"
                  autoComplete="new-password"
                  value={account.confirmPassword}
                  onChange={(e) =>
                    setAccountField(
                      "confirmPassword",
                      e.currentTarget.value,
                    )
                  }
                />
              </div>
              <div className="md:col-span-2">
                <Button type="submit" disabled={accountPending}>
                  {accountPending ? "Saving…" : "Save account changes"}
                </Button>
              </div>
            </form>
          </>
        ) : (
          <>
            <form onSubmit={handleMainSubmit} className="space-y-4">
              {tab === "business" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <Label htmlFor="doctorName">Doctor name</Label>
                    <Input
                      id="doctorName"
                      name="doctorName"
                      required
                      value={main.doctorName}
                      onChange={(e) =>
                        setField("doctorName", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <Label htmlFor="qualifications">Qualifications</Label>
                    <Input
                      id="qualifications"
                      name="qualifications"
                      value={main.qualifications}
                      onChange={(e) =>
                        setField("qualifications", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={main.phone}
                      onChange={(e) =>
                        setField("phone", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="whatsapp">WhatsApp</Label>
                    <Input
                      id="whatsapp"
                      name="whatsapp"
                      type="tel"
                      value={main.whatsapp}
                      onChange={(e) =>
                        setField("whatsapp", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      value={main.email}
                      onChange={(e) =>
                        setField("email", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="address">Address</Label>
                    <Input
                      id="address"
                      name="address"
                      value={main.address}
                      onChange={(e) =>
                        setField("address", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="website">Website</Label>
                    <Input
                      id="website"
                      name="website"
                      type="url"
                      value={main.website}
                      onChange={(e) =>
                        setField("website", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <Label htmlFor="socialLinks">Social links</Label>
                    <Input
                      id="socialLinks"
                      name="socialLinks"
                      placeholder='{"facebook": "...", "instagram": "..."}'
                      value={main.socialLinks}
                      onChange={(e) =>
                        setField("socialLinks", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <Label htmlFor="logo">Logo</Label>
                    <Input
                      ref={logoRef}
                      id="logo"
                      name="logo"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={onLogoChange}
                    />
                    {logoPending && (
                      <span className="text-xs text-muted-foreground">
                        Uploading…
                      </span>
                    )}
                    {messageBox(logoMessage)}
                    {(logoPreview || main.logoPath) && (
                      <div className="mt-2">
                        {logoPreview ? (
                          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo preview
                          <img
                            src={logoPreview}
                            alt="Logo preview"
                            className="h-20 w-20 rounded-md border object-cover"
                          />
                        ) : (
                          // eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo
                          <img
                            src={main.logoPath}
                            alt="Logo"
                            className="h-20 w-20 rounded-md border object-cover"
                          />
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}
              {tab === "pricing" && (
                <div className="grid gap-4 md:grid-cols-3">
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="sessionPrice">Session price</Label>
                    <Input
                      id="sessionPrice"
                      name="sessionPrice"
                      type="number"
                      min="0"
                      value={String(main.sessionPrice)}
                      onChange={(e) =>
                        setField("sessionPrice", Number(e.currentTarget.value) || 0)
                      }
                    />
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="currency">Currency</Label>
                    <Select
                      id="currency"
                      name="currency"
                      value={main.currency}
                      onChange={(e) =>
                        setField("currency", e.currentTarget.value)
                      }
                    >
                      {CURRENCIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Label htmlFor="discountType">Discount mode</Label>
                    <Select
                      id="discountType"
                      name="discountType"
                      value={main.discountType}
                      onChange={(e) =>
                        setField(
                          "discountType",
                          e.currentTarget.value === "percentage" ? "percentage" : "cash",
                        )
                      }
                    >
                      <option value="cash">Cash ({main.currency})</option>
                      <option value="percentage">Percentage (%)</option>
                    </Select>
                  </div>
                </div>
              )}
              {tab === "print" && (
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="flex flex-col gap-2 md:col-span-2">
                    <Label htmlFor="printFooterText">Print footer text</Label>
                    <Input
                      id="printFooterText"
                      name="printFooterText"
                      value={main.printFooterText}
                      onChange={(e) =>
                        setField("printFooterText", e.currentTarget.value)
                      }
                    />
                  </div>
                  <div className="flex items-center gap-2 md:col-span-2">
                    <input
                      id="showQrOnPrint"
                      name="showQrOnPrint"
                      type="checkbox"
                      checked={main.showQrOnPrint}
                      onChange={(e) =>
                        setField("showQrOnPrint", e.currentTarget.checked)
                      }
                    />
                    <Label htmlFor="showQrOnPrint">
                      Show QR code on print sheets
                    </Label>
                  </div>
                </div>
              )}
              <Button type="submit" disabled={mainPending}>
                {mainPending ? "Saving…" : "Save changes"}
              </Button>
            </form>
          </>
        )}
      </CardContent>
    </Card>
  );
}