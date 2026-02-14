"use client";

import { useTranslation } from "react-i18next";
import { cn } from "@/lib/utils";

const STATUS_COLORS: Record<string, string> = {
  // Quote internal status (State 1)
  draft: "bg-muted text-muted-foreground",
  sent: "bg-info/10 text-info",
  pending_approval: "bg-warning/10 text-warning dark:text-amber-400",
  changes_requested: "bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400",
  approved: "bg-success/10 text-success dark:text-emerald-400",
  rejected: "bg-destructive/10 text-destructive",
  // Company state (State 2)
  none: "bg-muted text-muted-foreground",
  pending: "bg-warning/10 text-warning dark:text-amber-400",
  // Legacy
  won: "bg-success/10 text-success dark:text-emerald-400",
  lost: "bg-destructive/10 text-destructive",
};

interface StatusBadgeProps {
  status: string;
  namespace?: string;
  className?: string;
}

export function StatusBadge({
  status,
  namespace = "quotes.status",
  className,
}: StatusBadgeProps) {
  const { t } = useTranslation();
  const label = t(`${namespace}.${status}`) || status;
  const colorClass = STATUS_COLORS[status] ?? "bg-muted text-muted-foreground";

  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold",
        colorClass,
        className
      )}
    >
      <span className="mr-1.5 inline-block size-1.5 rounded-full bg-current" />
      {label}
    </span>
  );
}
