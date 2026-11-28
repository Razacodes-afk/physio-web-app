import { getSettings } from "@/server/services/settings";
import { SettingsForm } from "@/components/settings-form";

export default async function SettingsPage() {
  const s = await getSettings();

  return (
    <SettingsForm
      settings={{
        businessName: s.businessName,
        doctorName: s.doctorName,
        qualifications: s.qualifications ?? "",
        phone: s.phone ?? "",
        whatsapp: s.whatsapp ?? "",
        email: s.email ?? "",
        address: s.address ?? "",
        website: s.website ?? "",
        socialLinks: s.socialLinks ?? "",
        logoPath: s.logoPath ?? "",
        sessionPrice: s.sessionPrice,
        currency: s.currency,
        discountType: s.discountType === "percentage" ? "percentage" : "cash",
        printTagline: s.printTagline ?? "",
        printFooterText: s.printFooterText ?? "",
        showQrOnPrint: s.showQrOnPrint,
      }}
    />
  );
}