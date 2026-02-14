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
import {
  useProductsQuery,
  useProductCategoriesQuery,
} from "@/queries/products/queries";
import {
  useCreateProduct,
  useUpdateProduct,
  useDeleteProduct,
} from "@/queries/products/mutations";
import { ProductForm } from "@/components/products/ProductForm";
import { exportToExcel } from "@/utils/exportExcel";
import { fetchProduct } from "@/services/products";
import type { Product } from "@/types/database";
import type { TableFilterState } from "@/types/api";
import { formatDateDisplay } from "@/utils/dateHelpers";

const PAGE_SIZE = 10;

export default function ProductsPage() {
  const { t } = useTranslation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [filters, setFilters] = useState<Partial<TableFilterState>>({});
  const [page, setPage] = useState(1);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());

  // Auto-open dialog from search (Ctrl+K)
  const openHandled = useRef(false);
  useEffect(() => {
    const openId = searchParams.get("open");
    if (openId && !openHandled.current) {
      openHandled.current = true;
      fetchProduct(openId)
        .then((product) => {
          setEditingProduct(product);
          setDialogOpen(true);
        })
        .catch(() => {})
        .finally(() => {
          router.replace("/products", { scroll: false });
        });
    }
  }, [searchParams, router]);

  const { data, isLoading, isPlaceholderData } = useProductsQuery(filters, page);
  const { data: categoriesData } = useProductCategoriesQuery();
  const categories = categoriesData ?? [];

  const createProduct = useCreateProduct();
  const updateProduct = useUpdateProduct();
  const deleteProduct = useDeleteProduct();

  const rows = data?.data ?? [];
  const totalCount = data?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const hasNextPage = page < totalPages;
  const hasPreviousPage = page > 1;

  const handleFiltersChange = (f: Partial<TableFilterState>) => {
    setFilters(f);
    setPage(1);
  };

  const columns: Column<Product>[] = [
    {
      id: "name",
      header: t("products.table.name"),
      cell: (row) => row.name,
    },
    {
      id: "category",
      header: t("products.table.category"),
      cell: (row) => {
        const cat = categories.find((c) => c.id === row.category_id);
        return cat?.name ?? "-";
      },
    },
    {
      id: "price",
      header: t("products.table.price"),
      cell: (row) =>
        row.base_price != null
          ? `${row.base_price} ${row.currency}`
          : "-",
    },
    {
      id: "createdAt",
      header: t("products.table.createdAt"),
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
              setEditingProduct(row);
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
    setEditingProduct(null);
    setDialogOpen(true);
  };

  const handleSubmit = (values: Omit<Product, "id" | "created_at" | "updated_at">) => {
    if (editingProduct) {
      updateProduct.mutate(
        { id: editingProduct.id, updates: values },
        {
          onSuccess: () => {
            setDialogOpen(false);
            setEditingProduct(null);
          },
        }
      );
    } else {
      createProduct.mutate(values, {
        onSuccess: () => setDialogOpen(false),
      });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    await deleteProduct.mutateAsync(deleteTarget.id);
    setDeleteTarget(null);
  };

  const handleExportExcel = () => {
    const selected = rows.filter((r) => selectedKeys.has(r.id));
    if (selected.length === 0) return;
    exportToExcel(selected as unknown as Record<string, unknown>[], "products");
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t("products.title")}</h1>
          <p className="text-muted-foreground">
            {totalCount > 0
              ? t("products.countLabel", { count: totalCount })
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
            {t("products.add")}
          </Button>
        </div>
      </div>

      <FilterBar filters={filters} onFiltersChange={handleFiltersChange} />

      {isLoading ? (
        <div className="flex justify-center py-12">{t("common.loading")}</div>
      ) : rows.length === 0 && page === 1 ? (
        <EmptyState
          titleKey="products.noProducts"
          actionLabelKey="products.add"
          onAction={handleAdd}
        />
      ) : (
        <>
          <DataTable
            columns={columns}
            data={rows}
            keyExtractor={(row) => row.id}
            emptyMessage={t("products.noProducts")}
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
          editingProduct
            ? t("products.modal.editTitle")
            : t("products.modal.addTitle")
        }
        footer={null}
      >
        <ProductForm
          defaultValues={editingProduct ?? undefined}
          categories={categories}
          onSubmit={handleSubmit}
          onCancel={() => setDialogOpen(false)}
          isSubmitting={createProduct.isPending || updateProduct.isPending}
        />
      </FormDialog>

      <DeleteDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        titleKey="common.delete"
        descriptionKey="products.deleteConfirm"
        onConfirm={handleConfirmDelete}
        isLoading={deleteProduct.isPending}
      />
    </div>
  );
}
