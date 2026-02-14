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
import type { Contact } from "@/types/database";

const contactSchema = z.object({
  company_id: z.string().min(1, "Company is required"),
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().optional(),
  job_title: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  mobile: z.string().optional(),
  whatsapp: z.string().optional(),
  is_decision_maker: z.boolean().optional(),
});

type ContactFormValues = z.infer<typeof contactSchema>;

interface ContactFormProps {
  defaultValues?: Partial<Contact>;
  companies: { id: string; name: string }[];
  onSubmit: (data: Omit<Contact, "id" | "created_at" | "updated_at">) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function ContactForm({
  defaultValues,
  companies,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: ContactFormProps) {
  const { t } = useTranslation();

  const form = useForm<ContactFormValues>({
    resolver: zodResolver(contactSchema),
    defaultValues: {
      company_id: defaultValues?.company_id ?? "",
      first_name: defaultValues?.first_name ?? "",
      last_name: defaultValues?.last_name ?? "",
      job_title: defaultValues?.job_title ?? "",
      email: defaultValues?.email ?? "",
      phone: defaultValues?.phone ?? "",
      mobile: defaultValues?.mobile ?? "",
      whatsapp: defaultValues?.whatsapp ?? "",
      is_decision_maker: defaultValues?.is_decision_maker ?? false,
    },
  });

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit({
      company_id: data.company_id,
      first_name: data.first_name,
      last_name: data.last_name || null,
      job_title: data.job_title || null,
      email: data.email || null,
      phone: data.phone || null,
      mobile: data.mobile || null,
      whatsapp: data.whatsapp || null,
      is_decision_maker: data.is_decision_maker ?? false,
      owner_id: defaultValues?.owner_id ?? null,
    });
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>{t("contacts.modal.company")}</Label>
        <Select
          value={form.watch("company_id")}
          onValueChange={(v) => form.setValue("company_id", v)}
        >
          <SelectTrigger>
            <SelectValue placeholder={t("contacts.modal.companyPlaceholder")} />
          </SelectTrigger>
          <SelectContent>
            {companies.map((c) => (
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
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("contacts.modal.firstName")}</Label>
          <Input
            {...form.register("first_name")}
            placeholder={t("contacts.modal.firstName")}
          />
          {form.formState.errors.first_name && (
            <p className="text-sm text-destructive">
              {form.formState.errors.first_name.message}
            </p>
          )}
        </div>
        <div className="space-y-2">
          <Label>{t("contacts.modal.lastName")}</Label>
          <Input
            {...form.register("last_name")}
            placeholder={t("contacts.modal.lastNamePlaceholder")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>{t("contacts.modal.jobTitle")}</Label>
        <Input
          {...form.register("job_title")}
          placeholder={t("contacts.modal.jobTitlePlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label>{t("contacts.modal.email")}</Label>
        <Input
          {...form.register("email")}
          type="email"
          placeholder={t("contacts.modal.emailPlaceholder")}
        />
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("contacts.modal.phone")}</Label>
          <Input
            {...form.register("phone")}
            placeholder={t("contacts.modal.phonePlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label>{t("contacts.modal.mobile")}</Label>
          <Input
            {...form.register("mobile")}
            placeholder={t("contacts.modal.mobilePlaceholder")}
          />
        </div>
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
