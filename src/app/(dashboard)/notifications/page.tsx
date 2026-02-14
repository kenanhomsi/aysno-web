"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { useNotificationsQuery } from "@/queries/notifications/queries";
import {
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "@/queries/notifications/mutations";
import { formatDateDisplay } from "@/utils/dateHelpers";
import { Bell, CheckCheck } from "lucide-react";

const PAGE_SIZE = 10;

function formatTimeAgo(date: string, t: (key: string, opts?: Record<string, unknown>) => string): string {
  const now = new Date();
  const then = new Date(date);
  const diff = Math.floor((now.getTime() - then.getTime()) / 1000);
  if (diff < 60) return t("notifications.justNow");
  if (diff < 3600)
    return t("notifications.minutesAgo", { count: Math.floor(diff / 60) });
  if (diff < 86400)
    return t("notifications.hoursAgo", { count: Math.floor(diff / 3600) });
  if (diff < 604800)
    return t("notifications.daysAgo", { count: Math.floor(diff / 86400) });
  return formatDateDisplay(date);
}

export default function NotificationsPage() {
  const { t } = useTranslation();
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const [page, setPage] = useState(1);

  const unreadOnly = filter === "unread";
  const { data, isLoading, isPlaceholderData } = useNotificationsQuery(page, unreadOnly);

  // Separate query for total counts (page 1, all) to show tab counts
  const { data: allData } = useNotificationsQuery(1, false);
  const { data: unreadData } = useNotificationsQuery(1, true);

  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const allCount = allData?.count ?? 0;
  const unreadCount = unreadData?.count ?? 0;

  const handleFilterChange = (f: "all" | "unread") => {
    setFilter(f);
    setPage(1);
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">{t("common.loading")}</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("notifications.title")}</h1>
          {allCount > 0 && (
            <p className="text-muted-foreground">
              {unreadCount > 0
                ? t("notifications.unread", { count: unreadCount })
                : t("notifications.allCaughtUp")}
            </p>
          )}
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllRead.mutate()}
            disabled={markAllRead.isPending}
          >
            <CheckCheck className="size-4 mr-2" />
            {t("notifications.markAll")}
          </Button>
        )}
      </div>

      {allCount > 0 && (
        <div className="flex gap-2 border-b border-border pb-2">
          <Button
            variant={filter === "all" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => handleFilterChange("all")}
          >
            {t("notifications.filterAll")} ({allCount})
          </Button>
          <Button
            variant={filter === "unread" ? "secondary" : "ghost"}
            size="sm"
            onClick={() => handleFilterChange("unread")}
          >
            {t("notifications.filterUnread")} ({unreadCount})
          </Button>
        </div>
      )}

      {rows.length === 0 && page === 1 ? (
        <EmptyState
          titleKey={
            filter === "unread"
              ? "notifications.allCaughtUp"
              : "notifications.empty"
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="space-y-2">
            {rows.map((n) => (
              <Card
                key={n.id}
                className={`cursor-pointer transition-colors hover:bg-muted/50 ${
                  !n.read_at ? "border-l-4 border-l-primary" : ""
                }`}
                onClick={() => !n.read_at && markRead.mutate(n.id)}
              >
                <CardContent className="flex gap-3 pt-4">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10">
                    <Bell className="size-5 text-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`font-medium ${!n.read_at ? "text-foreground" : "text-muted-foreground"}`}
                    >
                      {n.title}
                    </p>
                    <p className="text-sm text-muted-foreground line-clamp-2">
                      {n.body}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatTimeAgo(n.created_at, t)}
                    </p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
          <Pagination
            currentPage={page}
            totalPages={totalPages}
            totalItems={totalCount}
            hasNextPage={hasNextPage && !isPlaceholderData}
            hasPreviousPage={hasPreviousPage}
            onNext={() => setPage((p) => p + 1)}
            onPrevious={() => setPage((p) => p - 1)}
            onGoToPage={setPage}
          />
        </div>
      )}
    </div>
  );
}
