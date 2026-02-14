"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAllCompaniesQuery } from "@/queries/companies/queries";
import { useContactsQuery } from "@/queries/contacts/queries";

const quoteSchema = z.object({
  company_id: z.string().min(1, "Company is required"),
  contact_id: z.string().optional(),
  quote_date: z.string().min(1, "Quote date is required"),
  expiry_date: z.string().optional(),
  currency: z.string().min(1),
  note: z.string().optional(),
});

type QuoteFormValues = z.infer<typeof quoteSchema>;

export interface QuoteFormData {
  company_id: string;
  contact_id: string | null;
  quote_date: string;
  expiry_date: string | null;
  currency: string;
  note: string | null;
  name: string | null;
  created_by: string | null;
  status: string;
  company_state: string;
  total_amount: number;
  lost_reason: string | null;
  reviewed_by: string | null;
  reviewed_at: string | null;
  review_comment: string | null;
}

interface QuoteFormProps {
  onSubmit: (data: QuoteFormData) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
  userId?: string;
}

const CURRENCIES = ["USD", "EUR", "GBP", "SAR", "AED", "EGP", "JOD", "KWD"];

export function QuoteForm({
  onSubmit,
  onCancel,
  isSubmitting = false,
  userId,
}: QuoteFormProps) {
  const { t } = useTranslation();

  const form = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteSchema),
    defaultValues: {
      company_id: "",
      contact_id: "",
      quote_date: new Date().toISOString().split("T")[0],
      expiry_date: "",
      currency: "SAR",
      note: "",
    },
  });

  const selectedCompanyId = form.watch("company_id");

  const { data: companiesData, isLoading: companiesLoading } =
    useAllCompaniesQuery();

  // Fetch contacts for the selected company
  const { data: contactsData, isLoading: contactsLoading } =
    useContactsQuery(undefined, selectedCompanyId || undefined, 1);

  const contacts = contactsData?.data ?? [];

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit({
      company_id: data.company_id,
      contact_id: data.contact_id || null,
      quote_date: data.quote_date,
      expiry_date: data.expiry_date || null,
      currency: data.currency,
      note: data.note || null,
      name: null,
      created_by: userId ?? null,
      status: "draft",
      company_state: "none",
      total_amount: 0,
      lost_reason: null,
      reviewed_by: null,
      reviewed_at: null,
      review_comment: null,
    });
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Company */}
      <div className="space-y-2">
        <Label>{t("quotes.modal.company")}</Label>
        <Select
          value={form.watch("company_id")}
          onValueChange={(val) => {
            form.setValue("company_id", val);
            // Reset contact when company changes
            form.setValue("contact_id", "");
          }}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={
                companiesLoading
                  ? t("common.loading")
                  : t("quotes.modal.companyPlaceholder")
              }
            />
          </SelectTrigger>
          <SelectContent>
            {(companiesData ?? []).map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {form.formState.errors.company_id && (
          <p className="text-sm text-destructive">
            {form.formState.errors.company_id.message}
          </p>
        )}
      </div>

      {/* Contact (filtered by company) */}
      <div className="space-y-2">
        <Label>{t("quotes.modal.contact")}</Label>
        <Select
          value={form.watch("contact_id") || ""}
          onValueChange={(val) =>
            form.setValue("contact_id", val === "__none__" ? "" : val)
          }
          disabled={!selectedCompanyId}
        >
          <SelectTrigger>
            <SelectValue
              placeholder={
                contactsLoading && selectedCompanyId
                  ? t("common.loading")
                  : t("quotes.modal.contactPlaceholder")
              }
            />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="__none__">{t("common.none")}</SelectItem>
            {contacts.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.first_name} {c.last_name ?? ""}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Date fields */}
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("quotes.modal.quoteDate")}</Label>
          <DatePicker
            value={form.watch("quote_date")}
            onChange={(val) => form.setValue("quote_date", val, { shouldValidate: true })}
            placeholder={t("quotes.modal.quoteDate")}
            clearable={false}
          />
          {form.formState.errors.quote_date && (
            <p className="text-sm text-destructive">
              {form.formState.errors.quote_date.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label>{t("quotes.modal.expiryDate")}</Label>
          <DatePicker
            value={form.watch("expiry_date") ?? ""}
            onChange={(val) => form.setValue("expiry_date", val)}
            placeholder={t("quotes.modal.expiryDate")}
          />
        </div>
      </div>

      {/* Currency */}
      <div className="space-y-2">
        <Label>{t("quotes.modal.currency")}</Label>
        <Select
          value={form.watch("currency")}
          onValueChange={(val) => form.setValue("currency", val)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CURRENCIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Note */}
      <div className="space-y-2">
        <Label>{t("quotes.modal.notePlaceholder")}</Label>
        <textarea
          className="flex min-h-[60px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          placeholder={t("quotes.modal.notePlaceholder")}
          {...form.register("note")}
        />
      </div>

      {/* Actions */}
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
