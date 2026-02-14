"use client";

import { useState } from "react";
import { useTranslation } from "react-i18next";
import { DataTable, type Column } from "@/components/shared/DataTable";
import { EmptyState } from "@/components/shared/EmptyState";
import { Pagination } from "@/components/shared/Pagination";
import { useUsersQuery } from "@/queries/users/queries";
import {
  useCreateUser,
  useUpdateUser,
  useDeleteUser,
} from "@/queries/users/mutations";
import type { AppUser } from "@/types/database";
import { formatDateDisplay } from "@/utils/dateHelpers";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DeleteDialog } from "@/components/shared/DeleteDialog";
import {
  UserFormDialog,
  type UserFormData,
} from "@/components/admin/UserFormDialog";
import { Pencil, Trash2, UserPlus } from "lucide-react";

const PAGE_SIZE = 10;

const ROLE_LABELS: Record<AppUser["role"], string> = {
  "super-admin": "Super Admin",
  admin: "Admin",
  manager: "Manager",
  sales_rep: "Sales Rep",
  data_entry: "Data Entry",
};

export default function AdminUsersPage() {
  const { t } = useTranslation();
  const [page, setPage] = useState(1);

  // Dialogs state
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<AppUser | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deletingUser, setDeletingUser] = useState<AppUser | null>(null);

  const { data, isLoading, isPlaceholderData } = useUsersQuery(page);
  const createMutation = useCreateUser();
  const updateMutation = useUpdateUser();
  const deleteMutation = useDeleteUser();

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  /* ─── Handlers ─── */

  const handleAddClick = () => {
    setEditingUser(null);
    setFormOpen(true);
  };

  const handleEditClick = (user: AppUser) => {
    setEditingUser(user);
    setFormOpen(true);
  };

  const handleDeleteClick = (user: AppUser) => {
    setDeletingUser(user);
    setDeleteOpen(true);
  };

  const handleFormSubmit = async (formData: UserFormData) => {
    if (editingUser) {
      // Build update payload — only send changed / non-empty fields
      const updates: Record<string, unknown> = {};
      if (formData.full_name !== editingUser.full_name)
        updates.full_name = formData.full_name;
      if (formData.role !== editingUser.role) updates.role = formData.role;
      if (formData.can_approve_quotes !== editingUser.can_approve_quotes)
        updates.can_approve_quotes = formData.can_approve_quotes;
      if (formData.email.trim()) updates.email = formData.email.trim();
      if (formData.password) updates.password = formData.password;

      await updateMutation.mutateAsync({ id: editingUser.id, updates });
    } else {
      await createMutation.mutateAsync({
        email: formData.email,
        password: formData.password,
        full_name: formData.full_name,
        role: formData.role,
        can_approve_quotes: formData.can_approve_quotes,
      });
    }
    setFormOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deletingUser) return;
    await deleteMutation.mutateAsync(deletingUser.id);
    setDeleteOpen(false);
    setDeletingUser(null);
  };

  /* ─── Columns ─── */

  const columns: Column<AppUser>[] = [
    {
      id: "full_name",
      header: t("adminUsers.table.fullName"),
      cell: (row) => (
        <span className="font-medium">{row.full_name}</span>
      ),
    },
    {
      id: "role",
      header: t("adminUsers.table.role"),
      cell: (row) => (
        <Badge variant="secondary">{ROLE_LABELS[row.role] ?? row.role}</Badge>
      ),
    },
    {
      id: "can_approve_quotes",
      header: t("adminUsers.table.canApproveQuotes"),
      cell: (row) => (
        <span
          className={
            row.can_approve_quotes
              ? "font-medium text-emerald-500"
              : "text-muted-foreground"
          }
        >
          {row.can_approve_quotes ? t("adminUsers.table.yes") : t("adminUsers.table.no")}
        </span>
      ),
    },
    {
      id: "created_at",
      header: t("adminUsers.table.createdAt"),
      cell: (row) => formatDateDisplay(row.created_at),
    },
    {
      id: "actions",
      header: "",
      className: "w-24 text-right",
      cell: (row) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="icon"
            className="size-8"
            onClick={(e) => {
              e.stopPropagation();
              handleEditClick(row);
            }}
            title={t("adminUsers.actions.edit")}
          >
            <Pencil className="size-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="size-8 text-destructive hover:text-destructive"
            onClick={(e) => {
              e.stopPropagation();
              handleDeleteClick(row);
            }}
            title={t("adminUsers.actions.delete")}
          >
            <Trash2 className="size-4" />
          </Button>
        </div>
      ),
    },
  ];

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        {t("adminUsers.loading")}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">{t("adminUsers.title")}</h1>
        <Button onClick={handleAddClick} className="gap-2">
          <UserPlus className="size-4" />
          {t("adminUsers.addUser")}
        </Button>
      </div>

      {/* Table */}
      {rows.length === 0 && page === 1 ? (
        <EmptyState titleKey="adminUsers.empty" />
      ) : (
        <>
          <DataTable<AppUser>
            columns={columns}
            data={rows}
            keyExtractor={(row) => row.id}
            emptyMessage={t("adminUsers.empty")}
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

      {/* Add / Edit User Dialog */}
      <UserFormDialog
        open={formOpen}
        onOpenChange={setFormOpen}
        user={editingUser}
        onSubmit={handleFormSubmit}
        isLoading={createMutation.isPending || updateMutation.isPending}
      />

      {/* Delete User Dialog */}
      <DeleteDialog
        open={deleteOpen}
        onOpenChange={(open) => {
          setDeleteOpen(open);
          if (!open) setDeletingUser(null);
        }}
        titleKey="adminUsers.deleteConfirmTitle"
        descriptionKey="adminUsers.deleteConfirm"
        onConfirm={handleDeleteConfirm}
        isLoading={deleteMutation.isPending}
      />
    </div>
  );
}
