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
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useAuth } from "@/providers/AuthProvider";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

/* ─────────────── Style configs ─────────────── */

const STAT_CARD_STYLES = [
  {
    lightBg: "bg-indigo-50 dark:bg-indigo-500/10",
    iconColor: "text-indigo-600 dark:text-indigo-400",
    accentBorder: "border-l-indigo-500",
  },
  {
    lightBg: "bg-emerald-50 dark:bg-emerald-500/10",
    iconColor: "text-emerald-600 dark:text-emerald-400",
    accentBorder: "border-l-emerald-500",
  },
  {
    lightBg: "bg-amber-50 dark:bg-amber-500/10",
    iconColor: "text-amber-600 dark:text-amber-400",
    accentBorder: "border-l-amber-500",
  },
  {
    lightBg: "bg-violet-50 dark:bg-violet-500/10",
    iconColor: "text-violet-600 dark:text-violet-400",
    accentBorder: "border-l-violet-500",
  },
  {
    lightBg: "bg-cyan-50 dark:bg-cyan-500/10",
    iconColor: "text-cyan-600 dark:text-cyan-400",
    accentBorder: "border-l-cyan-500",
  },
  {
    lightBg: "bg-rose-50 dark:bg-rose-500/10",
    iconColor: "text-rose-600 dark:text-rose-400",
    accentBorder: "border-l-rose-500",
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

/* ─────────────── Skeleton Components ─────────────── */

function StatCardSkeleton() {
  return (
    <Card className="overflow-hidden border-l-4 border-l-transparent">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div className="space-y-3">
            <div className="h-3 w-20 animate-shimmer rounded" />
            <div className="h-8 w-16 animate-shimmer rounded" />
            <div className="h-3 w-28 animate-shimmer rounded" />
          </div>
          <div className="size-11 animate-shimmer rounded-xl" />
        </div>
      </CardContent>
    </Card>
  );
}

function PipelineSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="h-5 w-32 animate-shimmer rounded" />
      </CardHeader>
      <CardContent>
        <div className="h-6 w-full animate-shimmer rounded-full" />
        <div className="mt-4 grid grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-12 animate-shimmer rounded-lg" />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ActivitySkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 4 }).map((_, i) => (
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
          className="flex items-center justify-between rounded-lg border border-border/50 p-3"
        >
          <div className="space-y-2">
            <div className="h-3 w-32 animate-shimmer rounded" />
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
  switch (eventType) {
    case "created":
      return (
        <div className="flex size-9 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-500/10 dark:text-emerald-400">
          <CheckCircle className="size-4" />
        </div>
      );
    case "updated":
      return (
        <div className="flex size-9 items-center justify-center rounded-full bg-blue-100 text-blue-600 dark:bg-blue-500/10 dark:text-blue-400">
          <ArrowUpRight className="size-4" />
        </div>
      );
    case "deleted":
      return (
        <div className="flex size-9 items-center justify-center rounded-full bg-red-100 text-red-600 dark:bg-red-500/10 dark:text-red-400">
          <XCircle className="size-4" />
        </div>
      );
    case "status_changed":
      return (
        <div className="flex size-9 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400">
          <AlertCircle className="size-4" />
        </div>
      );
    default:
      return (
        <div className="flex size-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400">
          <Activity className="size-4" />
        </div>
      );
  }
}

/* ─────────────── Main Dashboard ─────────────── */

export default function DashboardPage() {
  const { t } = useTranslation();
  const { data: stats, isLoading } = useDashboardStatsQuery();
  const { data: recentActivity, isLoading: activityLoading } =
    useRecentActivityQuery();
  const { data: recentQuotes, isLoading: quotesLoading } =
    useRecentQuotesQuery();
  const { appUser } = useAuth();

  const firstName = appUser?.full_name?.split(" ")[0] ?? "there";
  const today = new Date();
  const dateStr = today.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  const totalQuotes = stats?.quotes ?? 0;
  const wonQuotes = stats?.acceptedQuotes ?? 0;
  const winRate = totalQuotes > 0 ? Math.round((wonQuotes / totalQuotes) * 100) : 0;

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
      hint: `${winRate}% win rate`,
      icon: FileText,
      href: "/quotes",
    },
    {
      title: "Revenue",
      value: formatCurrency(stats?.totalRevenue ?? 0),
      hint: `From ${wonQuotes} won deals`,
      icon: DollarSign,
      href: "/invoices",
    },
    {
      title: "Products",
      value: stats?.products ?? 0,
      hint: "Active catalog items",
      icon: Package,
      href: "/products",
    },
    {
      title: "Invoices",
      value: stats?.invoices ?? 0,
      hint: "Generated from won quotes",
      icon: Receipt,
      href: "/invoices",
    },
  ];

  /* Pipeline data */
  const pipeline = stats?.quotePipeline;
  const pipelineTotal =
    pipeline
      ? Object.values(pipeline).reduce((a, b) => a + b, 0)
      : 0;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ─── Welcome Banner ─── */}
      <div className="relative overflow-hidden rounded-2xl bg-linear-to-br from-primary via-primary to-indigo-700 p-6 text-primary-foreground shadow-xl md:p-8">
        <div className="relative z-10 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <div className="flex items-center gap-2 text-primary-foreground/70">
              <CalendarDays className="size-4" />
              <span className="text-sm font-medium">{dateStr}</span>
            </div>
            <h1 className="mt-2 text-2xl font-bold tracking-tight md:text-3xl">
              {getGreeting()}, {firstName}
            </h1>
            <p className="mt-1 max-w-lg text-sm text-primary-foreground/60">
              {t("dashboard.subtitle")}
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <TrendingUp className="size-4 text-emerald-300" />
              <div>
                <p className="text-xs text-primary-foreground/60">Win Rate</p>
                <p className="text-lg font-bold">{winRate}%</p>
              </div>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <DollarSign className="size-4 text-amber-300" />
              <div>
                <p className="text-xs text-primary-foreground/60">Revenue</p>
                <p className="text-lg font-bold">
                  {formatCurrency(stats?.totalRevenue ?? 0)}
                </p>
              </div>
            </div>
            {/* <div className="flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 backdrop-blur-sm">
              <Clock className="size-4 text-cyan-300" />
              <div>
                <p className="text-xs text-primary-foreground/60">Pending</p>
                <p className="text-lg font-bold">
                  {stats?.pendingQuotes ?? 0}
                </p>
              </div>
            </div> */}
          </div>
        </div>
        {/* Decorative shapes */}
        <div className="pointer-events-none absolute -right-10 -top-10 size-48 rounded-full bg-white/7" />
        <div className="pointer-events-none absolute -bottom-16 -right-6 size-64 rounded-full bg-white/4" />
        <div className="pointer-events-none absolute -left-8 bottom-0 size-32 rounded-full bg-white/5" />
        <div className="pointer-events-none absolute right-1/3 top-0 size-20 rounded-full bg-white/3" />
      </div>

      {/* ─── Stat Cards ─── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {isLoading
          ? Array.from({ length: 6 }).map((_, i) => (
            <StatCardSkeleton key={i} />
          ))
          : cards.map((card, index) => {
            const style = STAT_CARD_STYLES[index];
            return (
              <Link
                key={card.title}
                href={card.href}
                className={cn(
                  "group animate-fade-in",
                  index === 1 && "delay-100",
                  index === 2 && "delay-200",
                  index === 3 && "delay-100",
                  index === 4 && "delay-200",
                  index === 5 && "delay-300"
                )}
              >
                <Card
                  className={cn(
                    "h-full overflow-hidden border-l-4 transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5",
                    style.accentBorder
                  )}
                >
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                          {card.title}
                        </p>
                        <p className="text-2xl font-bold tracking-tight">
                          {card.value}
                        </p>
                        {card.hint && (
                          <p className="truncate text-xs text-muted-foreground">
                            {card.hint}
                          </p>
                        )}
                      </div>
                      <div
                        className={cn(
                          "flex size-11 shrink-0 items-center justify-center rounded-xl transition-transform group-hover:scale-110",
                          style.lightBg
                        )}
                      >
                        <card.icon
                          className={cn("size-5", style.iconColor)}
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
      </div>

      {/* ─── Quote Pipeline + Quick Stats Row ─── */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Pipeline */}
        <Card className="lg:col-span-2 animate-fade-in delay-200">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <BarChart3 className="size-5 text-primary" />
                Quote Pipeline
              </CardTitle>
              <Link
                href="/quotes"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <PipelineSkeleton />
            ) : pipeline && pipelineTotal > 0 ? (
              <>
                {/* Stacked bar */}
                <div className="flex h-7 w-full overflow-hidden rounded-full bg-muted">
                  {Object.entries(pipeline).map(([status, count]) => {
                    if (count === 0) return null;
                    const pct = (count / pipelineTotal) * 100;
                    return (
                      <div
                        key={status}
                        className={cn(
                          "relative transition-all duration-500",
                          PIPELINE_COLORS[status]
                        )}
                        style={{ width: `${pct}%` }}
                        title={`${PIPELINE_LABELS[status]}: ${count}`}
                      />
                    );
                  })}
                </div>
                {/* Legend grid */}
                <div className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 sm:grid-cols-4 lg:grid-cols-7">
                  {Object.entries(pipeline).map(([status, count]) => (
                    <div key={status} className="flex items-center gap-2">
                      <span
                        className={cn(
                          "size-2.5 shrink-0 rounded-full",
                          PIPELINE_COLORS[status]
                        )}
                      />
                      <span className="text-xs text-muted-foreground">
                        {PIPELINE_LABELS[status]}
                      </span>
                      <span className="ml-auto text-xs font-semibold">
                        {count}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <BarChart3 className="mb-2 size-8 opacity-40" />
                <p className="text-sm">No quotes yet</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Summary metrics */}
        <Card className="animate-fade-in delay-300">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-base">
              <Zap className="size-5 text-amber-500" />
              Quick Overview
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between rounded-lg bg-emerald-50 p-3 dark:bg-emerald-500/10">
              <div className="flex items-center gap-3">
                <CheckCircle className="size-5 text-emerald-600 dark:text-emerald-400" />
                <span className="text-sm font-medium">Won Deals</span>
              </div>
              <span className="text-lg font-bold text-emerald-700 dark:text-emerald-300">
                {stats?.acceptedQuotes ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-red-50 p-3 dark:bg-red-500/10">
              <div className="flex items-center gap-3">
                <XCircle className="size-5 text-red-600 dark:text-red-400" />
                <span className="text-sm font-medium">Lost Deals</span>
              </div>
              <span className="text-lg font-bold text-red-700 dark:text-red-300">
                {stats?.lostQuotes ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-amber-50 p-3 dark:bg-amber-500/10">
              <div className="flex items-center gap-3">
                <Clock className="size-5 text-amber-600 dark:text-amber-400" />
                <span className="text-sm font-medium">In Progress</span>
              </div>
              <span className="text-lg font-bold text-amber-700 dark:text-amber-300">
                {stats?.pendingQuotes ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between rounded-lg bg-slate-100 p-3 dark:bg-slate-500/10">
              <div className="flex items-center gap-3">
                <FileText className="size-5 text-slate-600 dark:text-slate-400" />
                <span className="text-sm font-medium">Drafts</span>
              </div>
              <span className="text-lg font-bold text-slate-700 dark:text-slate-300">
                {stats?.draftQuotes ?? 0}
              </span>
            </div>
            {/* Win rate progress */}
            <div className="pt-2">
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">
                  Conversion Rate
                </span>
                <span className="text-sm font-bold text-primary">
                  {winRate}%
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-linear-to-r from-primary to-indigo-400 transition-all duration-700"
                  style={{ width: `${winRate}%` }}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ─── Recent Activity + Recent Quotes ─── */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent Activity */}
        <Card className="animate-fade-in delay-300">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="size-5 text-primary" />
                Recent Activity
              </CardTitle>
              <Link
                href="/activities"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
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
                      "flex gap-3 rounded-lg p-2.5 transition-colors hover:bg-muted/50",
                      i < recentActivity.length - 1 &&
                      "border-b border-border/30"
                    )}
                  >
                    {getEventIcon(event.event_type)}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium leading-snug">
                        {event.title}
                      </p>
                      {event.body && (
                        <p className="mt-0.5 truncate text-xs text-muted-foreground">
                          {event.body}
                        </p>
                      )}
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {formatRelativeTime(event.created_at)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <Activity className="mb-2 size-8 opacity-40" />
                <p className="text-sm">No recent activity</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Quotes */}
        <Card className="animate-fade-in delay-400">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="size-5 text-primary" />
                Recent Quotes
              </CardTitle>
              <Link
                href="/quotes"
                className="text-xs font-medium text-primary hover:underline"
              >
                View all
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
                      href={`/quotes`}
                      className="group flex items-center justify-between rounded-lg border border-border/50 p-3 transition-all hover:border-primary/30 hover:bg-muted/30"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium">
                          {quote.name ?? "Untitled Quote"}
                        </p>
                        <div className="mt-1 flex items-center gap-2 text-xs text-muted-foreground">
                          <span>
                            {new Date(quote.quote_date).toLocaleDateString(
                              "en-US",
                              {
                                month: "short",
                                day: "numeric",
                              }
                            )}
                          </span>
                          <span className="text-border">|</span>
                          <span className="font-medium text-foreground">
                            ${quote.total_amount.toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge
                          className={cn(
                            "border-none text-[10px] font-semibold",
                            statusInfo.className
                          )}
                        >
                          {statusInfo.label}
                        </Badge>
                        <ArrowRight className="size-3.5 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
                <FileText className="mb-2 size-8 opacity-40" />
                <p className="text-sm">No quotes yet</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* ─── Quick Actions ─── */}
      <div>
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">
          Quick Actions
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "New Company",
              description: "Add a company to your CRM",
              href: "/companies",
              icon: Building2,
              color: "text-indigo-600 dark:text-indigo-400",
              bg: "bg-indigo-50 dark:bg-indigo-500/10",
            },
            {
              label: "Add Contact",
              description: "Create a new contact",
              href: "/contacts",
              icon: Users,
              color: "text-emerald-600 dark:text-emerald-400",
              bg: "bg-emerald-50 dark:bg-emerald-500/10",
            },
            {
              label: "Create Quote",
              description: "Draft a new proposal",
              href: "/quotes",
              icon: FileText,
              color: "text-amber-600 dark:text-amber-400",
              bg: "bg-amber-50 dark:bg-amber-500/10",
            },
            {
              label: "Add Product",
              description: "Expand your catalog",
              href: "/products",
              icon: Package,
              color: "text-violet-600 dark:text-violet-400",
              bg: "bg-violet-50 dark:bg-violet-500/10",
            },
          ].map((action) => (
            <Link key={action.label} href={action.href}>
              <Card className="group cursor-pointer border-border/50 transition-all duration-200 hover:border-primary/30 hover:shadow-md hover:-translate-y-0.5">
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className={cn(
                      "flex size-10 items-center justify-center rounded-lg transition-transform group-hover:scale-110",
                      action.bg
                    )}
                  >
                    <action.icon className={cn("size-5", action.color)} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{action.label}</p>
                    <p className="truncate text-xs text-muted-foreground">
                      {action.description}
                    </p>
                  </div>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100" />
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
