"use client";

import { useState, useMemo, useEffect, useRef } from "react";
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
import { useContactsQuery } from "@/queries/contacts/queries";
import { useAllCompaniesQuery } from "@/queries/companies/queries";
import {
  useCreateContact,
  useUpdateContact,
  useDeleteContact,
} from "@/queries/contacts/mutations";
import { ContactForm } from "@/components/contacts/ContactForm";
import { exportToExcel } from "@/utils/exportExcel";
import { fetchContact } from "@/services/contacts";
import type { Contact } from "@/types/database";
import type { TableFilterState } from "@/types/api";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function ContactsPage() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filters, setFilters] = useState<Partial<TableFilterState>>({});
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Contact | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Auto-open dialog from search (Ctrl+K)
  const openHandled = useRef(false);
  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId && !openHandled.current) {
      openHandled.current = true;
      fetchContact(openId)
        .then((contact) => {
          setEditingContact(contact);
          setDialogOpen(true);
        })
        .catch(() => {})
        .finally(() => {
          router.replace("/contacts", { scroll: false });
        });
    }
  }, [searchParams, router]);

  const { data, isLoading, isPlaceholderData } = useContactsQuery(filters, undefined, page);
  const { data: companies } = useAllCompaniesQuery();
  const companyList = companies ?? [];

  const createContact = useCreateContact();
  const updateContact = useUpdateContact();
  const deleteContact = useDeleteContact();

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  // Reset to page 1 when filters change
  const handleFiltersChange = (f: Partial<TableFilterState>) => {
    setFilters(f);
    setPage(1);
  };

  const columns: Column<Contact>[] = [
    {
      id: "name",
      header: t("contacts.table.name"),
      cell: (row) =>
        [row.first_name, row.last_name].filter(Boolean).join(" ") || "-",
    },
    {
      id: "company",
      header: t("contacts.table.company"),
      cell: (row) => {
        const company = companyList.find((c) => c.id === row.company_id);
        return company?.name ?? "—";
      },
    },
    {
      id: "role",
      header: t("contacts.table.role"),
      cell: (row) => row.job_title ?? "-",
    },
    {
      id: "createdAt",
      header: t("contacts.table.createdAt"),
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
              setEditingContact(row);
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
    setEditingContact(null);
    setDialogOpen(true);
  };

  const handleSubmit = (values: Omit<Contact, "id" | "created_at" | "updated_at">) => {
    if (editingContact) {
      updateContact.mutate(
        { id: editingContact.id, updates: values },
        {
          onSuccess: () => {
            setDialogOpen(false);
            setEditingContact(null);
          },
        }
      );
    } else {
      createContact.mutate(values, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteContact.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "contacts");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("contacts.title")}</h1>
          <p className="text-muted-foreground">
            {totalCount > 0
              ? t("contacts.countLabel", { count: totalCount })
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
            {t("contacts.add")}
          </Button>
        </div>
      </div>

      <FilterBar filters={filters} onFiltersChange={handleFiltersChange} />

      {isLoading ? (
        <div className="flex justify-center py-12">{t("common.loading")}</div>
      ) : rows.length === 0 && page === 1 ? (
        <EmptyState
          titleKey="contacts.noContacts"
          actionLabelKey="contacts.add"
          onAction={handleAdd}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            keyExtractor={(row) => row.id}
            emptyMessage={t("contacts.noContacts")}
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
          editingContact
            ? t("contacts.modal.editTitle")
            : t("contacts.modal.addTitle")
        }
        footer={null}
      >
        <ContactForm
          defaultValues={editingContact ?? undefined}
          companies={companyList}
          onSubmit={handleSubmit}
          onCancel={() => setDialogOpen(false)}
          isSubmitting={createContact.isPending || updateContact.isPending}
        />
      </FormDialog>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        titleKey="common.delete"
        descriptionKey="contacts.deleteConfirm"
        onConfirm={handleConfirmDelete}
        isLoading={deleteContact.isPending}
      />
    </div>
  );
}
