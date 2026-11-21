"use client";
import { GlobalBackButton } from "@/components/global-back-button";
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

/** Logo on a white plate. Falls back to the business name when no logo is uploaded. */
/** Logo plate. Falls back to the business name when no logo is uploaded. */
function Brand({
  businessName,
  logoPath,
  className,
}: {
  businessName: string;
  logoPath: string | null;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-center overflow-hidden rounded-xl bg-[var(--sb-logo-bg)] shadow-sm",
        className,
      )}
    >
      {logoPath ? (
        // eslint-disable-next-line @next/next/no-img-element -- user-uploaded logo
        <img
          src={logoPath}
          alt={businessName}
          className="h-auto w-full object-cover"
        />
      ) : (
        <span className="truncate px-2 py-4 text-center text-sm font-semibold text-[var(--sb-bg)]">
          {businessName}
        </span>
      )}
    </div>
  );
}

function NavLinks({
  onNavigate,
  horizontal = false,
}: {
  onNavigate?: () => void;
  horizontal?: boolean;
}) {
  const pathname = usePathname();
  return (
    <nav
      className={cn(
        "flex gap-1",
        horizontal ? "flex-row overflow-x-auto" : "flex-col",
      )}
    >
      {NAV.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(`${href}/`);
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              horizontal && "shrink-0",
              active
                ? "bg-[var(--sb-active-bg)] text-[var(--sb-active-fg)] shadow-sm"
                : "text-[var(--sb-fg)]/80 hover:bg-white/10 hover:text-[var(--sb-fg)]",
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
      className="justify-start gap-2 text-[var(--sb-fg)]/80 hover:bg-white/10 hover:text-[var(--sb-fg)]"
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
    <div className="flex min-h-screen">
      <IdleTimer />

      {/* Desktop sidebar: fixed to the screen height, so the footer never moves */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col self-start bg-[var(--sb-bg)] p-4 text-[var(--sb-fg)] md:flex">
        <Brand
          businessName={businessName}
          logoPath={logoPath}
          className="w-full shrink-0"
        />
        <div className="mt-6 min-h-0 flex-1 overflow-y-auto">
          <NavLinks />
        </div>
        <div className="mt-4 flex shrink-0 flex-col gap-1 border-t border-white/15 pt-4">
          <div className="truncate px-3 text-xs text-[var(--sb-fg)]/70">
            Signed in as {username}
          </div>
          <div className="flex items-center justify-between">
            <LogoutButton />
            <ThemeToggle className="text-[var(--sb-fg)] hover:bg-white/10" />
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Mobile header */}
        <header className="flex items-center justify-between gap-2 bg-[var(--sb-bg)] px-4 py-3 text-[var(--sb-fg)] md:hidden">
          <Brand
            businessName={businessName}
            logoPath={logoPath}
            className="h-12 w-40"
          />
          <div className="flex items-center gap-1">
            <ThemeToggle className="text-[var(--sb-fg)] hover:bg-white/10" />
            <Button
              variant="ghost"
              size="icon"
              aria-label="Log out"
              className="text-[var(--sb-fg)] hover:bg-white/10 hover:text-[var(--sb-fg)]"
              onClick={() => void signOut({ callbackUrl: "/login" })}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </header>
        <div className="border-t border-white/15 bg-[var(--sb-bg)] px-4 pb-3 md:hidden">
          <NavLinks horizontal />
        </div>

        <main className="flex-1 bg-[var(--page-bg)] p-4 md:p-8">
          <div className="mx-auto w-full max-w-5xl">
  <GlobalBackButton />
  {children}
</div>
        </main>
      </div>
    </div>
  );
}
