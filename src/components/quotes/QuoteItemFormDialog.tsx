"use client";

import { useEffect, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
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
import { useAllActiveProductsQuery } from "@/queries/products/queries";
import type { QuoteItem } from "@/types/database";

// ---------------------------------------------------------------------------
// Schema
// ---------------------------------------------------------------------------

const quoteItemSchema = z.object({
  product_id: z.string().nullable(),
  description: z.string().min(1, "Description is required"),
  quantity: z.number().min(0.01, "Quantity must be > 0"),
  unit_price: z.number().min(0, "Unit price must be >= 0"),
  discount_percent: z.number().min(0).max(100),
});

type QuoteItemFormValues = z.infer<typeof quoteItemSchema>;

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

interface QuoteItemFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  quoteId: string;
  editItem?: QuoteItem | null;
  onSubmit: (data: Omit<QuoteItem, "id">) => void;
  isSubmitting?: boolean;
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function QuoteItemFormDialog({
  open,
  onOpenChange,
  quoteId,
  editItem,
  onSubmit,
  isSubmitting = false,
}: QuoteItemFormDialogProps) {
  const { t } = useTranslation();
  const { data: products = [] } = useAllActiveProductsQuery();

  const isEdit = !!editItem;

  const form = useForm<QuoteItemFormValues>({
    resolver: zodResolver(quoteItemSchema),
    defaultValues: {
      product_id: null,
      description: "",
      quantity: 1,
      unit_price: 0,
      discount_percent: 0,
    },
  });

  // Reset form when dialog opens / editItem changes
  useEffect(() => {
    if (open) {
      if (editItem) {
        form.reset({
          product_id: editItem.product_id ?? null,
          description: editItem.description ?? "",
          quantity: editItem.quantity,
          unit_price: editItem.unit_price,
          discount_percent: editItem.discount_percent,
        });
      } else {
        form.reset({
          product_id: null,
          description: "",
          quantity: 1,
          unit_price: 0,
          discount_percent: 0,
        });
      }
    }
  }, [open, editItem, form]);

  // When a product is selected, fill description & price from the product
  const selectedProductId = form.watch("product_id");
  const productsMap = useMemo(() => {
    const map = new Map<string, (typeof products)[number]>();
    products.forEach((p) => map.set(p.id, p));
    return map;
  }, [products]);

  useEffect(() => {
    if (selectedProductId && productsMap.has(selectedProductId)) {
      const product = productsMap.get(selectedProductId)!;
      // Only auto-fill if the user hasn't already typed a description
      const currentDesc = form.getValues("description");
      if (!currentDesc || currentDesc === "") {
        form.setValue("description", product.name);
      }
      form.setValue("unit_price", product.base_price ?? 0);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedProductId]);

  // Computed line total
  const qty = form.watch("quantity");
  const price = form.watch("unit_price");
  const discount = form.watch("discount_percent");
  const lineTotal = useMemo(() => {
    const subtotal = (qty || 0) * (price || 0);
    const disc = discount || 0;
    return subtotal - subtotal * (disc / 100);
  }, [qty, price, discount]);

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit({
      quote_id: quoteId,
      product_id: data.product_id || null,
      description: data.description,
      quantity: data.quantity,
      unit_price: data.unit_price,
      discount_percent: data.discount_percent,
      line_total: parseFloat(
        ((data.quantity * data.unit_price) * (1 - data.discount_percent / 100)).toFixed(2)
      ),
    });
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? t("quotes.itemForm.editTitle", "Edit Item")
              : t("quotes.itemForm.addTitle", "Add Item")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Product Selector */}
          <div className="space-y-2">
            <Label>{t("quotes.itemForm.product", "Product")}</Label>
            <Select
              value={form.watch("product_id") ?? "__none__"}
              onValueChange={(v) => {
                form.setValue("product_id", v === "__none__" ? null : v);
              }}
            >
              <SelectTrigger>
                <SelectValue
                  placeholder={t(
                    "quotes.itemForm.productPlaceholder",
                    "Select a product (optional)"
                  )}
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__none__">
                  {t("quotes.itemForm.noProduct", "— No product —")}
                </SelectItem>
                {products.map((p) => (
                  <SelectItem key={p.id} value={p.id}>
                    {p.name}
                    {p.base_price != null && (
                      <span className="ml-1 text-muted-foreground">
                        ({p.base_price.toLocaleString()})
                      </span>
                    )}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>{t("quotes.itemForm.description", "Description")}</Label>
            <Input
              {...form.register("description")}
              placeholder={t(
                "quotes.itemForm.descriptionPlaceholder",
                "Item description"
              )}
            />
            {form.formState.errors.description && (
              <p className="text-sm text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          {/* Quantity & Unit Price */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>{t("quotes.itemForm.quantity", "Quantity")}</Label>
              <Input
                type="number"
                step="0.01"
                min="0.01"
                {...form.register("quantity", { valueAsNumber: true })}
              />
              {form.formState.errors.quantity && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.quantity.message}
                </p>
              )}
            </div>
            <div className="space-y-2">
              <Label>{t("quotes.itemForm.unitPrice", "Unit Price")}</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                {...form.register("unit_price", { valueAsNumber: true })}
              />
              {form.formState.errors.unit_price && (
                <p className="text-sm text-destructive">
                  {form.formState.errors.unit_price.message}
                </p>
              )}
            </div>
          </div>

          {/* Discount */}
          <div className="space-y-2">
            <Label>{t("quotes.itemForm.discount", "Discount %")}</Label>
            <Input
              type="number"
              step="0.1"
              min="0"
              max="100"
              {...form.register("discount_percent", { valueAsNumber: true })}
            />
          </div>

          {/* Line total preview */}
          <div className="flex items-center justify-between rounded-md bg-muted/50 px-3 py-2">
            <span className="text-sm font-medium text-muted-foreground">
              {t("quotes.itemForm.lineTotal", "Line Total")}
            </span>
            <span className="text-lg font-bold">
              {lineTotal.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting
                ? t("common.loading")
                : isEdit
                  ? t("common.save")
                  : t("quotes.itemForm.addButton", "Add Item")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
