"use client";

import { useState, useMemo } from "react";
import { useTranslation } from "react-i18next";
import Link from "next/link";
import { Download, Plus, Pencil, Eye, Trash2, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { FilterBar } from "@/components/shared/FilterBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormDialog } from "@/components/shared/FormDialog";
import { DeleteDialog } from "@/components/shared/DeleteDialog";
import { Pagination } from "@/components/shared/Pagination";
import { StatusBadge } from "@/components/shared/StatusBadge";
import { QuoteForm, type QuoteFormData } from "@/components/quotes/QuoteForm";
import { useQuotesQuery } from "@/queries/quotes/queries";
import { useAllCompaniesQuery } from "@/queries/companies/queries";
import {
  useCreateQuote,
  useDeleteQuote,
  useUpdateQuoteStatus,
  useUpdateCompanyState,
} from "@/queries/quotes/mutations";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAllowedNextStatuses,
  QUOTE_STATUS,
  COMPANY_STATE,
  COMPANY_STATE_OPTIONS,
  type QuoteStatus,
  type CompanyState,
} from "@/constants/quoteStatus";
import { exportToExcel } from "@/utils/exportExcel";
import type { Quote } from "@/types/database";
import type { TableFilterState } from "@/types/api";
import { formatDateDisplay } from "@/utils/dateHelpers";
import { exportQuoteToPdf } from "@/utils/quotePdf";

const PAGE_SIZE = 10;

/** Roles that count as "admin" for quote approval purposes */
const ADMIN_ROLES = ["super-admin", "admin", "manager"] as const;

function isAdminUser(role?: string, canApproveQuotes?: boolean): boolean {
  if (canApproveQuotes) return true;
  return ADMIN_ROLES.includes(role as (typeof ADMIN_ROLES)[number]);
}

export default function QuotesPage() {
  const { t } = useTranslation();
  const { appUser } = useAuth();
  const [filters, setFilters] = useState<Partial<TableFilterState>>({});
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Quote | null>(null);
  const [editTarget, setEditTarget] = useState<Quote | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  const [addDialogOpen, setAddDialogOpen] = useState(false);

  const { data, isLoading, isPlaceholderData } = useQuotesQuery(filters, page);
  const { data: companiesData } = useAllCompaniesQuery();
  const companyMap = useMemo(() => {
    const map = new Map<string, string>();
    companiesData?.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [companiesData]);
  const createQuote = useCreateQuote();
  const deleteQuote = useDeleteQuote();
  const updateStatus = useUpdateQuoteStatus();
  const updateCompanyStateMut = useUpdateCompanyState();

  const isAdmin = isAdminUser(appUser?.role, appUser?.can_approve_quotes);

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const handleFiltersChange = (f: Partial<TableFilterState>) => {
    setFilters(f);
    setPage(1);
  };

  // --- Status dialog state ---
  const [selectedStatus, setSelectedStatus] = useState<string>("");
  const [selectedCompanyState, setSelectedCompanyState] = useState<string>("");
  const [reviewComment, setReviewComment] = useState("");
  const [adminNote, setAdminNote] = useState("");
  const [exportingQuoteId, setExportingQuoteId] = useState<string | null>(null);

  const editCurrentStatus = (editTarget?.status ?? "draft") as QuoteStatus;
  const editCurrentCompanyState = (editTarget?.company_state ?? "none") as CompanyState;
  const editAllowedStatuses = getAllowedNextStatuses(editCurrentStatus, isAdmin);

  const resetDialogState = () => {
    setSelectedStatus("");
    setSelectedCompanyState("");
    setReviewComment("");
    setAdminNote("");
  };

  const handleOpenEdit = (quote: Quote) => {
    resetDialogState();
    setEditTarget(quote);
  };

  const handleCloseEdit = () => {
    setEditTarget(null);
    resetDialogState();
  };

  const handleSaveStatus = () => {
    if (!editTarget || !appUser) return;

    if (selectedStatus && selectedStatus !== editTarget.status) {
      const reviewMeta: {
        reviewed_by?: string;
        review_comment?: string;
        note?: string;
      } = {};

      if (
        isAdmin &&
        ([
          QUOTE_STATUS.APPROVED,
          QUOTE_STATUS.REJECTED,
          QUOTE_STATUS.CHANGES_REQUESTED,
        ] as QuoteStatus[]).includes(selectedStatus as QuoteStatus)
      ) {
        reviewMeta.reviewed_by = appUser.id;
        if (reviewComment.trim()) {
          reviewMeta.review_comment = reviewComment.trim();
        }
        if (
          selectedStatus === QUOTE_STATUS.CHANGES_REQUESTED &&
          adminNote.trim()
        ) {
          reviewMeta.note = adminNote.trim();
        }
      }

      updateStatus.mutate(
        {
          id: editTarget.id,
          status: selectedStatus as QuoteStatus,
          reviewMeta:
            Object.keys(reviewMeta).length > 0 ? reviewMeta : undefined,
        },
        { onSuccess: handleCloseEdit }
      );
      return;
    }

    if (
      selectedCompanyState &&
      selectedCompanyState !== editCurrentCompanyState
    ) {
      updateCompanyStateMut.mutate(
        {
          id: editTarget.id,
          companyState: selectedCompanyState as CompanyState,
        },
        { onSuccess: handleCloseEdit }
      );
      return;
    }

    handleCloseEdit();
  };

  const isSaving = updateStatus.isPending || updateCompanyStateMut.isPending;

  const handleExport = async (quote: Quote) => {
    try {
      setExportingQuoteId(quote.id);
      await exportQuoteToPdf({
        quote,
        exportedByName: appUser?.full_name ?? appUser?.id ?? "—",
        t,
      });
    } finally {
      setExportingQuoteId(null);
    }
  };

  const columns: Column<Quote>[] = [
    {
      id: "id",
      header: t("quotes.table.id"),
      cell: (row) => (
        <Link
          href={`/quotes/${row.id}`}
          className="font-medium text-primary hover:underline"
        >
          {row.id.slice(0, 8)}…
        </Link>
      ),
    },
    {
      id: "company_id",
      header: t("quotes.table.company"),
      cell: (row) => companyMap.get(row.company_id) ?? "—",
    },
    {
      id: "status",
      header: t("quotes.table.status"),
      cell: (row) => <StatusBadge status={row.status} />,
    },
    {
      id: "company_state",
      header: t("quotes.companyStateSection"),
      cell: (row) => (
        <StatusBadge
          status={row.company_state ?? "none"}
          namespace="quotes.companyState"
        />
      ),
    },
    {
      id: "total_amount",
      header: t("quotes.table.total"),
      cell: (row) => `${row.total_amount} ${row.currency}`,
    },
    {
      id: "createdAt",
      header: t("quotes.table.createdAt"),
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "actions",
      header: "",
      cell: (row) => (
        <div className="flex gap-1">
          <Button variant="ghost" size="icon" className="size-8" asChild title={t("common.view")}>
            <Link href={`/quotes/${row.id}`}>
              <Eye className="size-3.5" />
            </Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => void handleExport(row)}
            title={t("quotes.exportPdf")}
            disabled={exportingQuoteId === row.id}
          >
            <Download className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => handleOpenEdit(row)}
            title={t("quotes.changeStatus")}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-destructive"
            onClick={() => setDeleteTarget(row)}
            title={t("common.delete")}
          >
            <Trash2 className="size-3.5" />
          </Button>
        </div>
      ),
    },
  ];

  const handleAdd = () => {
    setAddDialogOpen(true);
  };

  const handleCreateQuote = (values: QuoteFormData) => {
    createQuote.mutate(values, {
      onSuccess: () => {
        setAddDialogOpen(false);
      },
    });
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteQuote.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "quotes");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("quotes.title")}</h1>
          <p className="text-muted-foreground">
            {totalCount > 0
              ? t("quotes.countLabel", { count: totalCount })
              : ""}
          </p>
        </div>
        <div className="flex gap-2">
          {selectedKeys.size > 0 && (
            <Button variant="outline" onClick={handleExportExcel}>
              <FileSpreadsheet className="size-4" />
              {t("common.exportSelected", { count: selectedKeys.size })}
            </Button>
          )}
          <Button onClick={handleAdd}>
            <Plus className="size-4" />
            {t("quotes.add")}
          </Button>
        </div>
      </div>

      <FilterBar filters={filters} onFiltersChange={handleFiltersChange} />

      {isLoading ? (
        <div className="flex justify-center py-12">{t("common.loading")}</div>
      ) : rows.length === 0 && page === 1 ? (
        <EmptyState
          titleKey="quotes.noQuotes"
          actionLabelKey="quotes.add"
          onAction={handleAdd}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            keyExtractor={(row) => row.id}
            emptyMessage={t("quotes.noQuotes")}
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
        </>
      )}

      {/* Add quote dialog */}
      <FormDialog
        open={addDialogOpen}
        onOpenChange={setAddDialogOpen}
        title={t("quotes.modal.addTitle")}
        footer={null}
      >
        <QuoteForm
          onSubmit={handleCreateQuote}
          onCancel={() => setAddDialogOpen(false)}
          isSubmitting={createQuote.isPending}
          userId={appUser?.id}
        />
      </FormDialog>

      {/* Delete dialog */}
      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        titleKey="common.delete"
        descriptionKey="quotes.deleteConfirm"
        onConfirm={handleConfirmDelete}
        isLoading={deleteQuote.isPending}
      />

      {/* Edit status dialog */}
      <Dialog open={!!editTarget} onOpenChange={(open) => !open && handleCloseEdit()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("quotes.changeStatus")}</DialogTitle>
          </DialogHeader>

          {editTarget && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium">
                  {t("quotes.statusSection")}:
                </span>
                <StatusBadge status={editTarget.status} />
              </div>

              {editAllowedStatuses.length > 0 ? (
                <div className="space-y-3">
                  <label className="text-sm font-medium">
                    {t("quotes.changeStatus")}
                  </label>
                  <Select
                    value={selectedStatus}
                    onValueChange={setSelectedStatus}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("quotes.changeStatus")} />
                    </SelectTrigger>
                    <SelectContent>
                      {editAllowedStatuses.map((s) => (
                        <SelectItem key={s} value={s}>
                          {t(`quotes.status.${s}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {isAdmin && selectedStatus && (
                    <div className="space-y-2">
                      <textarea
                        className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        placeholder={t("quotes.reviewCommentPlaceholder")}
                        value={reviewComment}
                        onChange={(e) => setReviewComment(e.target.value)}
                      />
                      {selectedStatus === QUOTE_STATUS.CHANGES_REQUESTED && (
                        <textarea
                          className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          placeholder={t("quotes.adminNotePlaceholder")}
                          value={adminNote}
                          onChange={(e) => setAdminNote(e.target.value)}
                        />
                      )}
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  {t("quotes.noTransitions")}
                </p>
              )}

              {isAdmin && editCurrentStatus === QUOTE_STATUS.APPROVED && (
                <div className="space-y-3 border-t pt-4">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">
                      {t("quotes.companyStateSection")}:
                    </span>
                    <StatusBadge
                      status={editCurrentCompanyState}
                      namespace="quotes.companyState"
                    />
                  </div>

                  {editCurrentCompanyState !== COMPANY_STATE.APPROVED && (
                    <>
                      <label className="text-sm font-medium">
                        {t("quotes.changeCompanyState")}
                      </label>
                      <Select
                        value={selectedCompanyState}
                        onValueChange={setSelectedCompanyState}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={t("quotes.changeCompanyState")}
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {COMPANY_STATE_OPTIONS.filter(
                            (s) => s !== editCurrentCompanyState
                          ).map((s) => (
                            <SelectItem key={s} value={s}>
                              {t(`quotes.companyState.${s}`)}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </>
                  )}

                  {editCurrentCompanyState === COMPANY_STATE.APPROVED && (
                    <p className="text-sm font-medium text-success">
                      {t("quotes.invoiceCreated")}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={handleCloseEdit}
              disabled={isSaving}
            >
              {t("common.cancel")}
            </Button>
            <Button
              onClick={handleSaveStatus}
              disabled={
                isSaving || (!selectedStatus && !selectedCompanyState)
              }
            >
              {isSaving ? t("common.loading") : t("common.save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
