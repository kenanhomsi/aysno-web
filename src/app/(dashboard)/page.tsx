"use client";

import { useTranslation } from "react-i18next";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  useDashboardStatsQuery,
  useRecentActivityQuery,
  useRecentQuotesQuery,
} from "@/queries/dashboard/queries";
import { useCompaniesForMapQuery } from "@/queries/companies/queries";
import dynamic from "next/dynamic";

const LeafletMap = dynamic(
  () =>
    import("@/components/companies/LeafletMap").then((mod) => mod.LeafletMap),
  {
    ssr: false,
    loading: () => <div className="h-[400px] animate-shimmer rounded-xl" />,
  }
);
import {
  Building2,
  Users,
  FileText,
  CheckCircle,
  TrendingUp,
  ArrowRight,
  DollarSign,
  Package,
  Receipt,
  Clock,
  XCircle,
  BarChart3,
  Activity,
  CalendarDays,
  ArrowUpRight,
  AlertCircle,
  MapPin,
  Target,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

/* ─────────────── Helpers ─────────────── */

function formatCurrency(amount: number): string {
  if (amount >= 1_000_000) return `$${(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `$${(amount / 1_000).toFixed(1)}K`;
  return `$${amount.toLocaleString()}`;
}

function formatRelativeTime(dateStr: string): string {
  const now = new Date();
  const date = new Date(dateStr);
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

/* ─────────────── Style configs ─────────────── */

const STAT_CARDS_CONFIG = [
  {
    bg: "bg-gradient-to-br from-indigo-500/10 via-indigo-500/5 to-transparent dark:from-indigo-500/15 dark:via-indigo-500/5",
    iconBg:
      "bg-indigo-500/10 text-indigo-600 dark:bg-indigo-400/10 dark:text-indigo-400",
    valueColor: "text-indigo-700 dark:text-indigo-300",
  },
  {
    bg: "bg-gradient-to-br from-emerald-500/10 via-emerald-500/5 to-transparent dark:from-emerald-500/15 dark:via-emerald-500/5",
    iconBg:
      "bg-emerald-500/10 text-emerald-600 dark:bg-emerald-400/10 dark:text-emerald-400",
    valueColor: "text-emerald-700 dark:text-emerald-300",
  },
  {
    bg: "bg-gradient-to-br from-violet-500/10 via-violet-500/5 to-transparent dark:from-violet-500/15 dark:via-violet-500/5",
    iconBg:
      "bg-violet-500/10 text-violet-600 dark:bg-violet-400/10 dark:text-violet-400",
    valueColor: "text-violet-700 dark:text-violet-300",
  },
  {
    bg: "bg-gradient-to-br from-amber-500/10 via-amber-500/5 to-transparent dark:from-amber-500/15 dark:via-amber-500/5",
    iconBg:
      "bg-amber-500/10 text-amber-600 dark:bg-amber-400/10 dark:text-amber-400",
    valueColor: "text-amber-700 dark:text-amber-300",
  },
  {
    bg: "bg-gradient-to-br from-cyan-500/10 via-cyan-500/5 to-transparent dark:from-cyan-500/15 dark:via-cyan-500/5",
    iconBg:
      "bg-cyan-500/10 text-cyan-600 dark:bg-cyan-400/10 dark:text-cyan-400",
    valueColor: "text-cyan-700 dark:text-cyan-300",
  },
  {
    bg: "bg-gradient-to-br from-rose-500/10 via-rose-500/5 to-transparent dark:from-rose-500/15 dark:via-rose-500/5",
    iconBg:
      "bg-rose-500/10 text-rose-600 dark:bg-rose-400/10 dark:text-rose-400",
    valueColor: "text-rose-700 dark:text-rose-300",
  },
] as const;

const PIPELINE_COLORS: Record<string, string> = {
  draft: "bg-slate-400 dark:bg-slate-500",
  sent: "bg-blue-500 dark:bg-blue-400",
  pending_approval: "bg-amber-500 dark:bg-amber-400",
  approved: "bg-emerald-500 dark:bg-emerald-400",
  won: "bg-green-600 dark:bg-green-500",
  lost: "bg-red-500 dark:bg-red-400",
  rejected: "bg-rose-400 dark:bg-rose-500",
};

const PIPELINE_DOT_COLORS: Record<string, string> = {
  draft: "bg-slate-400",
  sent: "bg-blue-500",
  pending_approval: "bg-amber-500",
  approved: "bg-emerald-500",
  won: "bg-green-600",
  lost: "bg-red-500",
  rejected: "bg-rose-400",
};

const PIPELINE_LABELS: Record<string, string> = {
  draft: "Draft",
  sent: "Sent",
  pending_approval: "Pending",
  approved: "Approved",
  won: "Won",
  lost: "Lost",
  rejected: "Rejected",
};

const STATUS_BADGE_MAP: Record<
  string,
  { label: string; className: string }
> = {
  draft: {
    label: "Draft",
    className:
      "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300",
  },
  sent: {
    label: "Sent",
    className:
      "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300",
  },
  pending_approval: {
    label: "Pending",
    className:
      "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  },
  changes_requested: {
    label: "Changes",
    className:
      "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300",
  },
  approved: {
    label: "Approved",
    className:
      "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  rejected: {
    label: "Rejected",
    className:
      "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  },
  won: {
    label: "Won",
    className:
      "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
  },
  lost: {
    label: "Lost",
    className:
      "bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300",
  },
};

/* ─────────────── Skeleton Components ─────────────── */

function StatCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border/50 bg-card p-5">
      <div className="flex items-start justify-between">
        <div className="space-y-3">
          <div className="h-3 w-20 animate-shimmer rounded" />
          <div className="h-8 w-16 animate-shimmer rounded" />
        </div>
        <div className="size-10 animate-shimmer rounded-xl" />
      </div>
    </div>
  );
}

function PipelineSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-8 w-full animate-shimmer rounded-full" />
      <div className="grid grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-14 animate-shimmer rounded-lg" />
        ))}
      </div>
    </div>
  );
}

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex gap-3">
          <div className="size-9 animate-shimmer rounded-full" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-3/4 animate-shimmer rounded" />
            <div className="h-3 w-1/2 animate-shimmer rounded" />
          </div>
        </div>
      ))}
    </div>
  );
}

function RecentQuotesSkeleton() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 5 }).map((_, i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded-xl border border-border/30 p-3.5"
        >
          <div className="space-y-2">
            <div className="h-3.5 w-32 animate-shimmer rounded" />
            <div className="h-3 w-20 animate-shimmer rounded" />
          </div>
          <div className="h-6 w-16 animate-shimmer rounded-md" />
        </div>
      ))}
    </div>
  );
}

/* ─────────────── Event icon helper ─────────────── */

function getEventIcon(eventType: string) {
  const base =
    "flex size-8 shrink-0 items-center justify-center rounded-lg";
  switch (eventType) {
    case "created":
      return (
        <div
          className={cn(
            base,
            "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400"
          )}
        >
          <CheckCircle className="size-4" />
        </div>
      );
    case "updated":
      return (
        <div
          className={cn(
            base,
            "bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400"
          )}
        >
          <ArrowUpRight className="size-4" />
        </div>
      );
    case "deleted":
      return (
        <div
          className={cn(
            base,
            "bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400"
          )}
        >
          <XCircle className="size-4" />
        </div>
      );
    case "status_changed":
      return (
        <div
          className={cn(
            base,
            "bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400"
          )}
        >
          <AlertCircle className="size-4" />
        </div>
      );
    default:
      return (
        <div
          className={cn(
            base,
            "bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400"
          )}
        >
          <Activity className="size-4" />
        </div>
      );
  }
}

/* ─────────────── Win Rate Ring ─────────────── */

function WinRateRing({
  percentage,
  size = 120,
}: {
  percentage: number;
  size?: number;
}) {
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (percentage / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/60"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#winRateGradient)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-all duration-1000 ease-out"
        />
        <defs>
          <linearGradient
            id="winRateGradient"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="var(--primary)" />
            <stop offset="100%" stopColor="#818cf8" />
          </linearGradient>
        </defs>
      </svg>
      <div className="absolute flex flex-col items-center">
        <span className="text-2xl font-bold tracking-tight">{percentage}%</span>
        <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          Win rate
        </span>
      </div>
    </div>
  );
}

/* ─────────────── Main Dashboard ─────────────── */

export default function DashboardPage() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useDashboardStatsQuery();
  const { data: recentActivity, isLoading: activityLoading } =
    useRecentActivityQuery();
  const { data: recentQuotes, isLoading: quotesLoading } =
    useRecentQuotesQuery();
  const { data: mapCompanies, isLoading: mapLoading } =
    useCompaniesForMapQuery();
  const { appUser } = useAuth();

  const firstName = appUser?.full_name?.split(" ")[0] ?? "there";
  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });

  const totalQuotes = stats?.quotes ?? 0;
  const wonQuotes = stats?.acceptedQuotes ?? 0;
  const winRate =
    totalQuotes > 0 ? Math.round((wonQuotes / totalQuotes) * 100) : 0;

  const cards = [
    {
      title: t("dashboard.companiesLabel"),
      value: stats?.companies ?? 0,
      hint: t("dashboard.companiesHint"),
      icon: Building2,
      href: "/companies",
    },
    {
      title: t("dashboard.customersLabel"),
      value: stats?.contacts ?? 0,
      hint: t("dashboard.customersHint"),
      icon: Users,
      href: "/contacts",
    },
    {
      title: t("dashboard.quotesLabel"),
      value: stats?.quotes ?? 0,
      hint: `${winRate}% ${t("dashboard.winRateLabel", { defaultValue: "win rate" })}`,
      icon: FileText,
      href: "/quotes",
    },
    {
      title: t("dashboard.revenueLabel", { defaultValue: "Revenue" }),
      value: formatCurrency(stats?.totalRevenue ?? 0),
      hint: t("dashboard.revenueHint", {
        count: wonQuotes,
        defaultValue: `From ${wonQuotes} won deals`,
      }),
      icon: DollarSign,
      href: "/invoices",
    },
    {
      title: t("dashboard.productsLabel", { defaultValue: "Products" }),
      value: stats?.products ?? 0,
      hint: t("dashboard.productsHint", {
        defaultValue: "Active catalog items",
      }),
      icon: Package,
      href: "/products",
    },
    {
      title: t("dashboard.invoicesLabel", { defaultValue: "Invoices" }),
      value: stats?.invoices ?? 0,
      hint: t("dashboard.invoicesHint", {
        defaultValue: "Generated from won quotes",
      }),
      icon: Receipt,
      href: "/invoices",
    },
  ];

  const pipeline = stats?.quotePipeline;
  const pipelineTotal = pipeline
    ? Object.values(pipeline).reduce((a, b) => a + b, 0)
    : 0;

  return (
    <div className="space-y-8 animate-fade-in">
      {/* ─── Welcome Section ─── */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary/90 via-primary to-indigo-700 dark:from-primary/80 dark:via-indigo-600 dark:to-indigo-800 p-7 text-white shadow-lg md:p-9">
        <div className="relative z-10">
          <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-white/60">
                <CalendarDays className="size-3.5" />
                <span className="text-xs font-medium tracking-wide">
                  {dateStr}
                </span>
              </div>
              <h1 className="text-2xl font-bold tracking-tight md:text-3xl lg:text-4xl">
                {getGreeting()}, {firstName}
              </h1>
              <p className="max-w-lg text-sm leading-relaxed text-white/50">
                {t("dashboard.subtitle")}
              </p>
            </div>

            {/* Quick summary pills */}
            <div className="flex flex-wrap gap-2.5">
              <div className="flex items-center gap-2.5 rounded-xl bg-white/8 px-4 py-2.5 backdrop-blur-md ring-1 ring-white/8">
                <div className="flex size-8 items-center justify-center rounded-lg bg-emerald-400/20">
                  <TrendingUp className="size-4 text-emerald-300" />
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/50">
                    {t("dashboard.winRateLabel", { defaultValue: "Win Rate" })}
                  </p>
                  <p className="text-lg font-bold leading-tight">{winRate}%</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 rounded-xl bg-white/8 px-4 py-2.5 backdrop-blur-md ring-1 ring-white/8">
                <div className="flex size-8 items-center justify-center rounded-lg bg-amber-400/20">
                  <DollarSign className="size-4 text-amber-300" />
                </div>
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-wider text-white/50">
                    {t("dashboard.revenueLabel", { defaultValue: "Revenue" })}
                  </p>
                  <p className="text-lg font-bold leading-tight">
                    {formatCurrency(stats?.totalRevenue ?? 0)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Decorative elements */}
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/4" />
        <div className="pointer-events-none absolute -bottom-20 -right-8 size-72 rounded-full bg-white/3" />
        <div className="pointer-events-none absolute -left-10 bottom-0 size-36 rounded-full bg-white/3" />
      </div>

      {/* ─── Stat Cards ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))
          : cards.map((card, index) => {
              const style = STAT_CARDS_CONFIG[index];
              return (
                <Link
                  key={card.title}
                  href={card.href}
                  className="group animate-fade-in"
                  style={{ animationDelay: `${index * 60}ms` }}
                >
                  <Card
                    className={cn(
                      "relative h-full overflow-hidden border-border/40 transition-all duration-300 hover:shadow-md hover:-translate-y-0.5 hover:border-primary/20",
                      style.bg
                    )}
                  >
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 space-y-1">
                          <p className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
                            {card.title}
                          </p>
                          <p
                            className={cn(
                              "text-2xl font-extrabold tracking-tight",
                              style.valueColor
                            )}
                          >
                            {card.value}
                          </p>
                          {card.hint && (
                            <p className="truncate text-[11px] text-muted-foreground/80">
                              {card.hint}
                            </p>
                          )}
                        </div>
                        <div
                          className={cn(
                            "flex size-10 shrink-0 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                            style.iconBg
                          )}
                        >
                          <card.icon className="size-[18px]" />
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              );
            })}
      </div>

      {/* ─── Pipeline + Win Rate ─── */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Pipeline */}
        <Card className="lg:col-span-2 animate-fade-in delay-100 border-border/40">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                  <BarChart3 className="size-4 text-primary" />
                </div>
                {t("dashboard.pipelineTitle", {
                  defaultValue: "Quote Pipeline",
                })}
              </CardTitle>
              <Link
                href="/quotes"
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {t("dashboard.viewAll", { defaultValue: "View all" })}
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <PipelineSkeleton />
            ) : pipeline && pipelineTotal > 0 ? (
              <div className="space-y-5">
                {/* Stacked bar */}
                <div className="flex h-8 w-full overflow-hidden rounded-xl bg-muted/50">
                  {Object.entries(pipeline).map(([status, count]) => {
                    if (count === 0) return null;
                    const pct = (count / pipelineTotal) * 100;
                    return (
                      <div
                        key={status}
                        className={cn(
                          "relative flex items-center justify-center transition-all duration-700",
                          PIPELINE_COLORS[status]
                        )}
                        style={{ width: `${pct}%` }}
                        title={`${PIPELINE_LABELS[status]}: ${count}`}
                      >
                        {pct > 8 && (
                          <span className="text-[10px] font-bold text-white drop-shadow-sm">
                            {count}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Legend */}
                <div className="flex flex-wrap gap-x-5 gap-y-2">
                  {Object.entries(pipeline).map(([status, count]) => (
                    <div key={status} className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-2 shrink-0 rounded-full",
                          PIPELINE_DOT_COLORS[status]
                        )}
                      />
                      <span className="text-xs text-muted-foreground">
                        {PIPELINE_LABELS[status]}
                      </span>
                      <span className="text-xs font-semibold">{count}</span>
                    </div>
                  ))}
                </div>

                {/* Pipeline breakdown cards */}
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {(
                    [
                      {
                        key: "won",
                        label: t("dashboard.wonDeals", {
                          defaultValue: "Won",
                        }),
                        icon: CheckCircle,
                        color:
                          "text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-500/10",
                      },
                      {
                        key: "lost",
                        label: t("dashboard.lostDeals", {
                          defaultValue: "Lost",
                        }),
                        icon: XCircle,
                        color:
                          "text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10",
                      },
                      {
                        key: "pending_approval",
                        label: t("dashboard.pendingLabel", {
                          defaultValue: "Pending",
                        }),
                        icon: Clock,
                        color:
                          "text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10",
                      },
                      {
                        key: "draft",
                        label: t("dashboard.draftsLabel", {
                          defaultValue: "Drafts",
                        }),
                        icon: FileText,
                        color:
                          "text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-500/10",
                      },
                    ] as const
                  ).map((item) => {
                    const Icon = item.icon;
                    const val =
                      pipeline[item.key as keyof typeof pipeline] ?? 0;
                    return (
                      <div
                        key={item.key}
                        className="flex items-center gap-3 rounded-xl border border-border/30 bg-card p-3"
                      >
                        <div
                          className={cn(
                            "flex size-9 items-center justify-center rounded-lg",
                            item.color
                          )}
                        >
                          <Icon className="size-4" />
                        </div>
                        <div>
                          <p className="text-lg font-bold leading-tight">
                            {val}
                          </p>
                          <p className="text-[10px] font-medium text-muted-foreground">
                            {item.label}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <BarChart3 className="mb-3 size-10 opacity-30" />
                <p className="text-sm font-medium">
                  {t("dashboard.noPipeline", {
                    defaultValue: "No quotes yet",
                  })}
                </p>
                <p className="mt-1 text-xs text-muted-foreground/60">
                  {t("dashboard.noPipelineHint", {
                    defaultValue:
                      "Create your first quote to see the pipeline",
                  })}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Win Rate + Quick Stats */}
        <Card className="animate-fade-in delay-200 border-border/40">
          <CardHeader className="pb-4">
            <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
              <div className="flex size-8 items-center justify-center rounded-lg bg-amber-500/10">
                <Target className="size-4 text-amber-500" />
              </div>
              {t("dashboard.performanceTitle", {
                defaultValue: "Performance",
              })}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col items-center gap-6">
            {isLoading ? (
              <div className="size-[120px] animate-shimmer rounded-full" />
            ) : (
              <WinRateRing percentage={winRate} />
            )}

            {/* Quick metrics */}
            <div className="w-full space-y-2.5">
              <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 p-3 dark:bg-emerald-500/8">
                <div className="flex items-center gap-2.5">
                  <CheckCircle className="size-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="text-sm font-medium">
                    {t("dashboard.wonDeals", { defaultValue: "Won Deals" })}
                  </span>
                </div>
                <span className="text-base font-bold text-emerald-700 dark:text-emerald-300">
                  {stats?.acceptedQuotes ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-red-50/80 p-3 dark:bg-red-500/8">
                <div className="flex items-center gap-2.5">
                  <XCircle className="size-4 text-red-600 dark:text-red-400" />
                  <span className="text-sm font-medium">
                    {t("dashboard.lostDeals", { defaultValue: "Lost Deals" })}
                  </span>
                </div>
                <span className="text-base font-bold text-red-700 dark:text-red-300">
                  {stats?.lostQuotes ?? 0}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-amber-50/80 p-3 dark:bg-amber-500/8">
                <div className="flex items-center gap-2.5">
                  <Clock className="size-4 text-amber-600 dark:text-amber-400" />
                  <span className="text-sm font-medium">
                    {t("dashboard.inProgress", {
                      defaultValue: "In Progress",
                    })}
                  </span>
                </div>
                <span className="text-base font-bold text-amber-700 dark:text-amber-300">
                  {stats?.pendingQuotes ?? 0}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Recent Activity + Recent Quotes ─── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="animate-fade-in delay-200 border-border/40">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
                <div className="flex size-8 items-center justify-center rounded-lg bg-primary/10">
                  <Activity className="size-4 text-primary" />
                </div>
                {t("dashboard.recentActivity", {
                  defaultValue: "Recent Activity",
                })}
              </CardTitle>
              <Link
                href="/activities"
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {t("dashboard.viewAll", { defaultValue: "View all" })}
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <ActivitySkeleton />
            ) : recentActivity && recentActivity.length > 0 ? (
              <div className="space-y-1">
                {recentActivity.map((event, i) => (
                  <div
                    key={event.id}
                    className={cn(
                      "flex gap-3 rounded-xl p-2.5 transition-colors hover:bg-muted/40",
                      i < recentActivity.length - 1 &&
                        "border-b border-border/20"
                    )}
                  >
                    {getEventIcon(event.event_type)}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug">
                        {event.title}
                      </p>
                      {event.body && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground/70">
                          {event.body}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 pt-0.5 text-[11px] tabular-nums text-muted-foreground/60">
                      {formatRelativeTime(event.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <Activity className="mb-3 size-10 opacity-30" />
                <p className="text-sm font-medium">
                  {t("dashboard.noActivity", {
                    defaultValue: "No recent activity",
                  })}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Quotes */}
        <Card className="animate-fade-in delay-300 border-border/40">
          <CardHeader className="pb-4">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
                <div className="flex size-8 items-center justify-center rounded-lg bg-violet-500/10">
                  <FileText className="size-4 text-violet-500" />
                </div>
                {t("dashboard.recentQuotes", {
                  defaultValue: "Recent Quotes",
                })}
              </CardTitle>
              <Link
                href="/quotes"
                className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
              >
                {t("dashboard.viewAll", { defaultValue: "View all" })}
                <ArrowRight className="size-3" />
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {quotesLoading ? (
              <RecentQuotesSkeleton />
            ) : recentQuotes && recentQuotes.length > 0 ? (
              <div className="space-y-2">
                {recentQuotes.map((quote) => {
                  const statusInfo =
                    STATUS_BADGE_MAP[quote.status] ?? STATUS_BADGE_MAP.draft;
                  return (
                    <Link
                      key={quote.id}
                      href="/quotes"
                      className="group flex items-center justify-between rounded-xl border border-border/30 p-3.5 transition-all duration-200 hover:border-primary/20 hover:bg-muted/30 hover:shadow-sm"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold">
                          {quote.name ?? "Untitled Quote"}
                        </p>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                          <span className="tabular-nums">
                            {new Date(quote.quote_date).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" }
                            )}
                          </span>
                          <span className="size-1 rounded-full bg-border" />
                          <span className="font-semibold text-foreground">
                            ${quote.total_amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Badge
                          className={cn(
                            "border-none text-[10px] font-semibold",
                            statusInfo.className
                          )}
                        >
                          {statusInfo.label}
                        </Badge>
                        <ArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-all duration-200 group-hover:opacity-100 group-hover:translate-x-0.5" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-12 text-muted-foreground">
                <FileText className="mb-3 size-10 opacity-30" />
                <p className="text-sm font-medium">
                  {t("dashboard.noQuotes", { defaultValue: "No quotes yet" })}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ─── Company Locations Map ─── */}
      <Card className="animate-fade-in delay-300 border-border/40">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2.5 text-base font-semibold">
              <div className="flex size-8 items-center justify-center rounded-lg bg-teal-500/10">
                <MapPin className="size-4 text-teal-500" />
              </div>
              {t("dashboard.mapTitle", { defaultValue: "Company Locations" })}
            </CardTitle>
            <Link
              href="/companies"
              className="flex items-center gap-1 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
            >
              {t("dashboard.viewAll", { defaultValue: "View all" })}
              <ArrowRight className="size-3" />
            </Link>
          </div>
        </CardHeader>
        <CardContent>
          {mapLoading ? (
            <div className="h-[400px] animate-shimmer rounded-xl" />
          ) : mapCompanies && mapCompanies.length > 0 ? (
            <div className="overflow-hidden rounded-xl">
              <LeafletMap companies={mapCompanies} height={400} />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
              <MapPin className="mb-3 size-10 opacity-30" />
              <p className="text-sm font-medium">
                {t("dashboard.noLocations", {
                  defaultValue: "No company locations yet",
                })}
              </p>
              <p className="mt-1 text-xs text-muted-foreground/60">
                {t("dashboard.noLocationsHint", {
                  defaultValue:
                    "Add coordinates to companies to see them on the map",
                })}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* ─── Quick Actions ─── */}
      <div className="animate-fade-in delay-400">
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          {t("dashboard.quickActions", { defaultValue: "Quick Actions" })}
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: t("dashboard.actionNewCompany", {
                defaultValue: "New Company",
              }),
              description: t("dashboard.actionNewCompanyDesc", {
                defaultValue: "Add a company to your CRM",
              }),
              href: "/companies",
              icon: Building2,
              color: "text-indigo-600 dark:text-indigo-400",
              bg: "bg-indigo-500/10",
            },
            {
              label: t("dashboard.actionAddContact", {
                defaultValue: "Add Contact",
              }),
              description: t("dashboard.actionAddContactDesc", {
                defaultValue: "Create a new contact",
              }),
              href: "/contacts",
              icon: Users,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-500/10",
            },
            {
              label: t("dashboard.actionCreateQuote", {
                defaultValue: "Create Quote",
              }),
              description: t("dashboard.actionCreateQuoteDesc", {
                defaultValue: "Draft a new proposal",
              }),
              href: "/quotes",
              icon: FileText,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-500/10",
            },
            {
              label: t("dashboard.actionAddProduct", {
                defaultValue: "Add Product",
              }),
              description: t("dashboard.actionAddProductDesc", {
                defaultValue: "Expand your catalog",
              }),
              href: "/products",
              icon: Package,
              color: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-500/10",
            },
          ].map((action) => (
            <Link key={action.label} href={action.href}>
              <Card className="group h-full cursor-pointer border-border/30 transition-all duration-200 hover:border-primary/20 hover:shadow-md hover:-translate-y-0.5">
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className={cn(
                      "flex size-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                      action.bg
                    )}
                  >
                    <action.icon className={cn("size-[18px]", action.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{action.label}</p>
                    <p className="truncate text-xs text-muted-foreground/70">
                      {action.description}
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground/40 transition-all duration-200 group-hover:text-primary group-hover:translate-x-0.5" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
