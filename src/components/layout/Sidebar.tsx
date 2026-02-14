"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  LayoutDashboard,
  Building2,
  Users,
  FileText,
  Receipt,
  Package,
  Activity,
  Bell,
  Shield,
  UserCog,
  ScrollText,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { useAuth } from "@/providers/AuthProvider";
import Image from "next/image";
import Logo from "../../../public/app-icon.svg";
const MAIN_NAV = [
  { href: "/", labelKey: "tabs.dashboard", icon: LayoutDashboard },
  { href: "/companies", labelKey: "tabs.companies", icon: Building2 },
  { href: "/contacts", labelKey: "tabs.contacts", icon: Users },
  { href: "/quotes", labelKey: "tabs.quotes", icon: FileText },
  { href: "/invoices", labelKey: "tabs.invoices", icon: Receipt },
  { href: "/products", labelKey: "tabs.products", icon: Package },
  { href: "/activities", labelKey: "tabs.activityFeed", icon: Activity },
  { href: "/notifications", labelKey: "tabs.notifications", icon: Bell },
] as const;

const ADMIN_NAV = [
  { href: "/admin", labelKey: "tabs.adminDashboard", icon: Shield },
  { href: "/admin/users", labelKey: "tabs.users", icon: UserCog },
  { href: "/admin/audit-logs", labelKey: "tabs.auditLogs", icon: ScrollText },
] as const;

const adminRoles = ["super-admin", "admin"] as const;

export function Sidebar({
  collapsed,
  onToggle,
  className,
}: {
  collapsed: boolean;
  onToggle: () => void;
  className?: string;
}) {
  const { t } = useTranslation();
  const pathname = usePathname();
  const { appUser } = useAuth();
  const isAdmin =
    appUser &&
    adminRoles.includes(appUser.role as (typeof adminRoles)[number]);

  const NavLink = ({
    href,
    labelKey,
    icon: Icon,
  }: {
    href: string;
    labelKey: string;
    icon: React.ComponentType<{ className?: string }>;
  }) => {
    const isActive =
      href === "/"
        ? pathname === "/"
        : pathname === href || pathname.startsWith(href + "/");

    const link = (
      <Link
        href={href}
        className={cn(
          "group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200",
          isActive
            ? "bg-sidebar-active text-sidebar-active-foreground shadow-sm"
            : "text-sidebar-foreground hover:bg-sidebar-active/60 hover:text-sidebar-active-foreground"
        )}
      >
        {isActive && (
          <div className="absolute left-0 top-1/2 h-6 w-[3px] -translate-y-1/2 rounded-r-full bg-primary" />
        )}
        <Icon
          className={cn(
            "size-[18px] shrink-0 transition-colors",
            isActive ? "text-primary" : "text-muted-foreground group-hover:text-primary/70"
          )}
        />
        {!collapsed && (
          <span className="truncate">{t(labelKey)}</span>
        )}
      </Link>
    );

    if (collapsed) {
      return (
        <Tooltip delayDuration={0}>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right" sideOffset={12}>
            {t(labelKey)}
          </TooltipContent>
        </Tooltip>
      );
    }

    return link;
  };

  return (
    <TooltipProvider>
      <aside
        className={cn(
          "flex h-screen flex-col border-r border-sidebar-border bg-sidebar transition-all duration-300 ease-in-out",
          collapsed ? "w-[68px]" : "w-60",
          className
        )}
      >
        {/* Brand */}
        <div className="flex h-16 items-center gap-3 border-b border-sidebar-border px-4">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-md">
            <Image src={Logo} alt="Asyno CRM" width={24} height={24} />
          </div>
          {!collapsed && (
            <div className="flex flex-col overflow-hidden">
              <span className="truncate text-sm font-bold tracking-tight text-foreground">
                {t("app.name")}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                CRM Platform
              </span>
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {!collapsed && (
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Main
            </p>
          )}
          {MAIN_NAV.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              labelKey={item.labelKey}
              icon={item.icon}
            />
          ))}
          {isAdmin && (
            <>
              <div className="my-3 h-px bg-sidebar-border" />
              {!collapsed && (
                <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  Admin
                </p>
              )}
              {ADMIN_NAV.map((item) => (
                <NavLink
                  key={item.href}
                  href={item.href}
                  labelKey={item.labelKey}
                  icon={item.icon}
                />
              ))}
            </>
          )}
        </nav>

        {/* Collapse toggle */}
        <div className="border-t border-sidebar-border p-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={onToggle}
            className={cn(
              "w-full justify-center text-muted-foreground hover:text-foreground",
              !collapsed && "justify-start gap-2"
            )}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            {collapsed ? (
              <ChevronRight className="size-4" />
            ) : (
              <>
                <ChevronLeft className="size-4" />
                <span className="text-xs">Collapse</span>
              </>
            )}
          </Button>
        </div>
      </aside>
    </TooltipProvider>
  );
}
