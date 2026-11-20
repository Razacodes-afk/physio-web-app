"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  LogOut,
  PersonStanding,
  Settings as SettingsIcon,
  Users,
} from "lucide-react";
import { ThemeToggle } from "@/components/theme-toggle";
import { IdleTimer } from "@/components/idle-timer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/patients", label: "Patients", icon: Users },
  { href: "/postures", label: "Postures", icon: PersonStanding },
  { href: "/settings", label: "Settings", icon: SettingsIcon },
];

export interface AppShellProps {
  businessName: string;
  logoPath: string | null;
  username: string;
  children: React.ReactNode;
}

function Brand({
  businessName,
  logoPath,
}: {
  businessName: string;
  logoPath: string | null;
}) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      {logoPath ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo
        <img
          src={logoPath}
          alt=""
          className="h-9 w-9 shrink-0 rounded-md border border-sidebar-border object-cover"
        />
      ) : (
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-sidebar-accent text-sm font-semibold text-sidebar-accent-foreground">
          {businessName.slice(0, 1).toUpperCase()}
        </div>
      )}
      <span className="truncate text-sm font-semibold">{businessName}</span>
    </div>
  );
}

function NavLinks({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav className="flex flex-col gap-1">
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-sidebar-accent text-sidebar-accent-foreground"
                : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
            )}
          >
            <Icon className="h-4 w-4" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

function LogoutButton() {
  return (
    <Button
      variant="ghost"
      size="sm"
      className="justify-start gap-2 text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
      onClick={() => void signOut({ callbackUrl: "/login" })}
    >
      <LogOut className="h-4 w-4" />
      Log out
    </Button>
  );
}

export function AppShell({
  businessName,
  logoPath,
  username,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-full">
      <IdleTimer />

      {/* Desktop sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-sidebar-border bg-sidebar-background p-4 text-sidebar-foreground md:flex">
        <Brand businessName={businessName} logoPath={logoPath} />
        <div className="mt-6 flex-1">
          <NavLinks />
        </div>
        <div className="mt-4 flex flex-col gap-1 border-t border-sidebar-border pt-4">
          <div className="truncate px-3 text-xs text-muted-foreground">
            Signed in as {username}
          </div>
          <div className="flex items-center justify-between">
            <LogoutButton />
            <ThemeToggle />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex items-center justify-between gap-2 border-b border-border bg-card px-4 py-3 md:hidden">
          <Brand businessName={businessName} logoPath={logoPath} />
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Log out"
              onClick={() => void signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <div className="border-b border-border bg-card px-4 py-2 md:hidden">
          <NavLinks />
        </div>

        <main className="flex-1 bg-background p-4 md:p-8">
          <div className="mx-auto w-full max-w-5xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
