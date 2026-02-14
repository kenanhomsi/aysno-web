"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Product } from "@/types/database";
import type { ProductCategory } from "@/types/database";

const productSchema = z.object({
  name: z.string().min(1, "Name is required"),
  sku: z.string().optional(),
  category_id: z.number().nullable().optional(),
  base_price: z.number().nullable().optional(),
  currency: z.string().optional(),
  is_active: z.boolean().optional(),
});

type ProductFormValues = z.infer<typeof productSchema>;

interface ProductFormProps {
  defaultValues?: Partial<Product>;
  categories: ProductCategory[];
  onSubmit: (data: Omit<Product, "id" | "created_at" | "updated_at">) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function ProductForm({
  defaultValues,
  categories,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: ProductFormProps) {
  const { t } = useTranslation();

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      sku: defaultValues?.sku ?? "",
      category_id: defaultValues?.category_id ?? null,
      base_price: defaultValues?.base_price ?? null,
      currency: defaultValues?.currency ?? "SAR",
      is_active: defaultValues?.is_active ?? true,
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    const catId =
      data.category_id === null || data.category_id === undefined
        ? null
        : data.category_id;
    onSubmit({
      name: data.name,
      sku: data.sku || null,
      category_id: catId,
      base_price: data.base_price ?? null,
      currency: data.currency ?? "SAR",
      is_active: data.is_active ?? true,
    });
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>{t("products.modal.name")}</Label>
        <Input
          {...form.register("name")}
          placeholder={t("products.modal.namePlaceholder")}
        />
        {form.formState.errors.name && (
          <p className="text-sm text-destructive">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>
      <div className="space-y-2">
        <Label>{t("products.modal.sku")}</Label>
        <Input
          {...form.register("sku")}
          placeholder={t("products.modal.skuPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label>{t("products.modal.category")}</Label>
        <Select
          value={
            form.watch("category_id") != null
              ? String(form.watch("category_id"))
              : ""
          }
          onValueChange={(v) =>
            form.setValue("category_id", v ? Number(v) : null)
          }
        >
          <SelectTrigger>
            <SelectValue placeholder={t("products.modal.categoryPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {categories.map((c) => (
              <SelectItem key={c.id} value={String(c.id)}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="space-y-2">
        <Label>{t("products.modal.price")}</Label>
        <Input
          type="number"
          step="0.01"
          {...form.register("base_price", { valueAsNumber: true })}
          placeholder={t("products.modal.pricePlaceholder")}
        />
      </div>
      <div className="flex justify-end gap-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? t("common.loading") : t("common.save")}
        </Button>
      </div>
    </form>
  );
}
