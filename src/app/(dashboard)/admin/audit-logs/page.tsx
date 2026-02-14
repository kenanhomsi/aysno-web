"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { useAuditLogsQuery } from "@/queries/auditLogs/queries";
import { useAllUsersQuery } from "@/queries/users/queries";
import type { AuditLog } from "@/types/database";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function AuditLogsPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  const { data, isLoading, isPlaceholderData } = useAuditLogsQuery(page);
  const { data: usersData } = useAllUsersQuery();
  const userMap = useMemo(() => {
    const map = new Map<string, string>();
    usersData?.forEach((u) => map.set(u.id, u.full_name));
    return map;
  }, [usersData]);

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const columns: Column<AuditLog>[] = [
    {
      id: "created_at",
      header: "Date",
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "action",
      header: "Action",
      cell: (row) => row.action,
    },
    {
      id: "table_name",
      header: "Table",
      cell: (row) => row.table_name,
    },
    {
      id: "entity_id",
      header: "Entity ID",
      cell: (row) => row.entity_id ? row.entity_id.slice(0, 8) + "…" : "—",
    },
    {
      id: "actor_user_id",
      header: "Actor",
      cell: (row) => {
        if (!row.actor_user_id) return "—";
        return userMap.get(row.actor_user_id) ?? row.actor_user_id.slice(0, 8) + "…";
      },
    },
    {
      id: "source",
      header: "Source",
      cell: (row) => row.source,
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        {t("auditLogs.loading")}
      </div>
    );
  }

  if (rows.length === 0 && page === 1) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">{t("auditLogs.title")}</h1>
        <EmptyState titleKey="auditLogs.emptyTitle" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("auditLogs.title")}</h1>
      </div>
      <DataTable<AuditLog>
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
        emptyMessage={t("auditLogs.emptyTitle")}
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
