import { z } from "zod";
import { emptyable } from "./common";

export const settingsSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  doctorName: z.string().trim().min(1, "Doctor name is required").max(120),
  qualifications: emptyable(z.string().trim().max(200)),
  phone: emptyable(z.string().trim().max(30)),
  whatsapp: emptyable(z.string().trim().max(30)),
  email: emptyable(z.string().trim().email("Invalid email").max(120)),
  address: emptyable(z.string().trim().max(300)),
  website: emptyable(z.string().trim().max(120)),
  socialLinks: emptyable(z.string().trim().max(500)),
  logoPath: emptyable(z.string()),
  sessionPrice: z.coerce.number().int().min(0).max(1000000),
  currency: z.string().trim().min(1).max(8).default("PKR"),
  discountType: z.enum(["cash", "percentage"]).default("cash"),
  printTagline: emptyable(z.string().trim().max(200)),
  printFooterText: emptyable(z.string().trim().max(200)),
  showQrOnPrint: z.coerce.boolean().default(false),
});

export type SettingsInput = z.input<typeof settingsSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "New passwords do not match",
    path: ["confirmPassword"],
  });

export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;