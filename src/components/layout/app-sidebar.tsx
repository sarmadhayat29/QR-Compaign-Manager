"use client";

import type { ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  QrCode,
  FileText,
  Settings,
  Heart,
  Clock3,
  Download,
  UserRound,
  FolderHeart,
  ChartColumn,
} from "lucide-react";
import { APP_NAME } from "@/lib/constants";
import { CAMPAIGN_MANAGER_ENABLED } from "@/lib/features";
import { cn } from "@/lib/utils";

const libraryNav = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/my-qr", label: "My QR Codes", icon: FolderHeart },
  { href: "/favorites", label: "Favorites", icon: Heart },
  { href: "/recent", label: "Recently Generated", icon: Clock3 },
  { href: "/downloads", label: "Downloads", icon: Download },
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/settings", label: "Settings", icon: Settings },
] as const;

const workspaceNav = [
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/campaigns", label: "Campaigns", icon: QrCode },
  { href: "/analytics", label: "Analytics", icon: ChartColumn },
  { href: "/reports", label: "Reports", icon: FileText },
] as const;

interface AppSidebarProps {
  className?: string;
  onNavigate?: () => void;
}

function NavLink({
  href,
  label,
  icon: Icon,
  pathname,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: ComponentType<{ className?: string }>;
  pathname: string;
  onNavigate?: () => void;
}) {
  const active =
    href === "/dashboard"
      ? pathname === "/dashboard"
      : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn(
        "flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active
          ? "bg-sidebar-accent font-medium text-sidebar-accent-foreground"
          : "text-muted-foreground hover:bg-sidebar-accent/70 hover:text-foreground",
      )}
    >
      <Icon className="size-4 shrink-0" aria-hidden />
      {label}
    </Link>
  );
}

export function AppSidebar({ className, onNavigate }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <aside
      className={cn(
        "flex h-full w-60 shrink-0 flex-col border-r border-border bg-sidebar text-sidebar-foreground",
        className,
      )}
    >
      <div className="flex h-14 items-center gap-2 border-b border-sidebar-border px-4">
        <div className="flex size-7 items-center justify-center rounded-md bg-foreground text-background">
          <QrCode className="size-4" aria-hidden />
        </div>
        <div className="min-w-0">
          <p className="truncate font-heading text-sm font-semibold tracking-tight">
            {APP_NAME}
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            Your QR library
          </p>
        </div>
      </div>

      <nav
        className="flex flex-1 flex-col gap-4 overflow-y-auto p-3"
        aria-label="Main"
      >
        <div className="space-y-1">
          <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
            Library
          </p>
          {libraryNav.map((item) => (
            <NavLink
              key={item.href}
              {...item}
              pathname={pathname}
              onNavigate={onNavigate}
            />
          ))}
        </div>

        {CAMPAIGN_MANAGER_ENABLED ? (
          <div className="space-y-1">
            <p className="px-2.5 pb-1 text-[10px] font-semibold tracking-[0.14em] text-muted-foreground uppercase">
              Workspace
            </p>
            {workspaceNav.map((item) => (
              <NavLink
                key={item.href}
                {...item}
                pathname={pathname}
                onNavigate={onNavigate}
              />
            ))}
          </div>
        ) : null}
      </nav>

      <div className="border-t border-sidebar-border p-3">
        <Link
          href="/template/custom"
          onClick={onNavigate}
          className="flex items-center justify-center rounded-lg border border-border bg-background px-2.5 py-2 text-xs font-medium transition-colors hover:bg-muted"
        >
          Create a QR code
        </Link>
      </div>
    </aside>
  );
}
