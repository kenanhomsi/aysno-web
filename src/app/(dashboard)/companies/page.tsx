"use client";

import { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Plus, Pencil, Trash2, FileSpreadsheet } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { FilterBar } from "@/components/shared/FilterBar";
import { EmptyState } from "@/components/shared/EmptyState";
import { FormDialog } from "@/components/shared/FormDialog";
import { DeleteDialog } from "@/components/shared/DeleteDialog";
import { Pagination } from "@/components/shared/Pagination";
import { useCompaniesQuery } from "@/queries/companies/queries";
import {
  useCreateCompany,
  useUpdateCompany,
  useDeleteCompany,
} from "@/queries/companies/mutations";
import { CompanyForm } from "@/components/companies/CompanyForm";
import { exportToExcel } from "@/utils/exportExcel";
import { fetchCompany } from "@/services/companies";
import type { Company } from "@/types/database";
import type { TableFilterState } from "@/types/api";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function CompaniesPage() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filters, setFilters] = useState<Partial<TableFilterState>>({});
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Company | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Auto-open dialog from search (Ctrl+K)
  const openHandled = useRef(false);
  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId && !openHandled.current) {
      openHandled.current = true;
      fetchCompany(openId)
        .then((company) => {
          setEditingCompany(company);
          setDialogOpen(true);
        })
        .catch(() => {})
        .finally(() => {
          // Clean up the URL
          router.replace("/companies", { scroll: false });
        });
    }
  }, [searchParams, router]);

  const { data, isLoading, isPlaceholderData } = useCompaniesQuery(filters, page);

  const createCompany = useCreateCompany();
  const updateCompany = useUpdateCompany();
  const deleteCompany = useDeleteCompany();

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const handleFiltersChange = (f: Partial<TableFilterState>) => {
    setFilters(f);
    setPage(1);
  };

  const columns: Column<Company>[] = [
    {
      id: "name",
      header: t("companies.table.name"),
      cell: (row) => row.name,
    },
    {
      id: "industry",
      header: t("companies.table.industry"),
      cell: (row) => row.industry ?? "-",
    },
    {
      id: "size",
      header: t("companies.table.size"),
      cell: (row) => row.size_label ?? "-",
    },
    {
      id: "createdAt",
      header: t("companies.table.createdAt"),
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "actions",
      header: "",
      cell: (row) => (
        <div className="flex gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={() => {
              setEditingCompany(row);
              setDialogOpen(true);
            }}
            title={t("common.edit")}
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
    setEditingCompany(null);
    setDialogOpen(true);
  };

  const handleSubmit = (values: Omit<Company, "id" | "created_at" | "updated_at">) => {
    if (editingCompany) {
      updateCompany.mutate(
        { id: editingCompany.id, updates: values },
        {
          onSuccess: () => {
            setDialogOpen(false);
            setEditingCompany(null);
          },
        }
      );
    } else {
      createCompany.mutate(values, {
        onSuccess: () => {
          setDialogOpen(false);
        },
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteCompany.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "companies");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("companies.title")}</h1>
          <p className="text-muted-foreground">
            {totalCount > 0
              ? t("companies.countLabel", { count: totalCount })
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
            {t("companies.add")}
          </Button>
        </div>
      </div>

      <FilterBar filters={filters} onFiltersChange={handleFiltersChange} />

      {isLoading ? (
        <div className="flex justify-center py-12">{t("common.loading")}</div>
      ) : rows.length === 0 && page === 1 ? (
        <EmptyState
          titleKey="companies.noCompanies"
          actionLabelKey="companies.add"
          onAction={handleAdd}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            keyExtractor={(row) => row.id}
            emptyMessage={t("companies.noCompanies")}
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

      <FormDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        title={
          editingCompany
            ? t("companies.modal.editTitle")
            : t("companies.modal.addTitle")
        }
        footer={null}
        className="max-w-2xl"
      >
        <CompanyForm
          defaultValues={editingCompany ?? undefined}
          onSubmit={handleSubmit}
          onCancel={() => setDialogOpen(false)}
          isSubmitting={
            createCompany.isPending || updateCompany.isPending
          }
        />
      </FormDialog>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        titleKey="common.delete"
        descriptionKey="companies.deleteConfirm"
        onConfirm={handleConfirmDelete}
        isLoading={deleteCompany.isPending}
      />
    </div>
  );
}
