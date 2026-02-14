"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { useInvoicesQuery } from "@/queries/invoices/queries";
import { useAllCompaniesQuery } from "@/queries/companies/queries";
import { exportToExcel } from "@/utils/exportExcel";
import type { InvoiceWithQuote } from "@/services/invoices";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function InvoicesPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const { data, isLoading, isPlaceholderData } = useInvoicesQuery(page);
  const { data: companiesData } = useAllCompaniesQuery();
  const companyMap = useMemo(() => {
    const map = new Map<string, string>();
    companiesData?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [companiesData]);

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const columns: Column<InvoiceWithQuote>[] = [
    {
      id: "company",
      header: t("invoices.table.company"),
      cell: (row) => {
        const companyId = row.quote?.company_id;
        return companyId ? (companyMap.get(companyId) ?? "—") : "—";
      },
    },
    {
      id: "quoteDate",
      header: t("invoices.table.quoteDate"),
      cell: (row) =>
        row.quote ? formatDateDisplay(row.quote.quote_date) : "-",
    },
    {
      id: "created",
      header: t("invoices.table.created"),
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "total",
      header: t("invoices.table.total"),
      cell: (row) =>
        row.quote
          ? `${row.quote.total_amount} ${row.quote.currency}`
          : "-",
    },
  ];

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "invoices");
  };

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">{t("common.loading")}</div>
    );
  }

  if (rows.length === 0 && page === 1) {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-bold">{t("invoices.title")}</h1>
        <EmptyState
          titleKey="invoices.noInvoices"
          descriptionKey="invoices.noInvoicesHint"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("invoices.title")}</h1>
          {totalCount > 0 && (
            <p className="text-muted-foreground">
              {totalCount} {t("invoices.table.total")}
            </p>
          )}
        </div>
        {selectedKeys.size > 0 && (
          <Button variant="outline" onClick={handleExportExcel}>
            <FileSpreadsheet className="size-4" />
            {t("common.exportSelected", { count: selectedKeys.size })}
          </Button>
        )}
      </div>
      <DataTable
        columns={columns}
        data={rows}
        keyExtractor={(row) => row.id}
        emptyMessage={t("invoices.noInvoices")}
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
