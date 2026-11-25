import type { Metadata } from "next";
import { GlobalToaster } from "@/components/ui/alert";
import "./globals.css";

export const metadata: Metadata = {
  title: "DPT Clinic",
  description: "DPT clinic management — patients, sessions, postures and print sheets.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("theme");var d=t?t==="dark":matchMedia("(prefers-color-scheme: dark)").matches;document.documentElement.classList.toggle("dark",d);document.documentElement.setAttribute("data-theme",d?"dark":"light")}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full bg-background font-sans text-foreground antialiased">
        <GlobalToaster />
        {children}
      </body>
    </html>
  );
}