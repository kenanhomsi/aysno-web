"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { useActivityEventsQuery } from "@/queries/activityEvents/queries";
import { exportToExcel } from "@/utils/exportExcel";
import type { ActivityEvent } from "@/types/database";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function ActivitiesPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const { data, isLoading, isPlaceholderData } = useActivityEventsQuery(page);

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const columns: Column<ActivityEvent>[] = [
    {
      id: "created_at",
      header: t("companies.table.createdAt"),
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "event_type",
      header: "Type",
      cell: (row) => row.event_type,
    },
    {
      id: "entity_type",
      header: "Entity",
      cell: (row) => row.entity_type,
    },
    {
      id: "title",
      header: "Title",
      cell: (row) => row.title,
    },
    {
      id: "body",
      header: "Details",
      cell: (row) => row.body ?? "-",
    },
  ];

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "activities");
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">{t("common.loading")}</div>
    );
  }

  if (rows.length === 0 && page === 1) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t("activities.title")}</h1>
        <EmptyState titleKey="activities.noActivities" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("activities.title")}</h1>
          <p className="text-muted-foreground">
            {t("activities.countLabel", { count: totalCount })}
          </p>
        </div>
        {selectedKeys.size > 0 && (
          <Button variant="outline" onClick={handleExportExcel}>
            <FileSpreadsheet className="size-4" />
            {t("common.exportSelected", { count: selectedKeys.size })}
          </Button>
        )}
      </div>
      <DataTable<ActivityEvent>
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
        emptyMessage={t("activities.noActivities")}
        selectable
        selectedKeys={selectedKeys}
        onSelectionChange={setSelectedKeys}
      />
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
  );
}
