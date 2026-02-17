"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useTranslation } from "react-i18next";
import dynamic from "next/dynamic";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MapPin, CheckCircle2 } from "lucide-react";
import { reverseGeocode } from "@/utils/geocoding";
import type { Company } from "@/types/database";

const LocationPickerMap = dynamic(
  () =>
    import("@/components/companies/LocationPickerMap").then(
      (mod) => mod.LocationPickerMap
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-[250px] animate-shimmer rounded-lg border border-border" />
    ),
  }
);

const companySchema = z.object({
  name: z.string().min(1, "Name is required"),
  industry: z.string().optional(),
  size_label: z.string().optional(),
  website: z.string().optional(),
  phone: z.string().optional(),
  email: z.string().optional(),
  country: z.string().optional(),
  city: z.string().optional(),
  address: z.string().optional(),
  status: z.string().optional(),
  source: z.string().optional(),
});

type CompanyFormValues = z.infer<typeof companySchema>;

interface CompanyFormProps {
  defaultValues?: Partial<Company>;
  onSubmit: (data: Omit<Company, "id" | "created_at" | "updated_at">) => void;
  onCancel: () => void;
  isSubmitting?: boolean;
}

export function CompanyForm({
  defaultValues,
  onSubmit,
  onCancel,
  isSubmitting = false,
}: CompanyFormProps) {
  const { t } = useTranslation();
  const [latitude, setLatitude] = useState<number | null>(
    defaultValues?.latitude ?? null
  );
  const [longitude, setLongitude] = useState<number | null>(
    defaultValues?.longitude ?? null
  );

  const form = useForm<CompanyFormValues>({
    resolver: zodResolver(companySchema),
    defaultValues: {
      name: defaultValues?.name ?? "",
      industry: defaultValues?.industry ?? "",
      size_label: defaultValues?.size_label ?? "",
      website: defaultValues?.website ?? "",
      phone: defaultValues?.phone ?? "",
      email: defaultValues?.email ?? "",
      country: defaultValues?.country ?? "",
      city: defaultValues?.city ?? "",
      address: defaultValues?.address ?? "",
      status: defaultValues?.status ?? "",
      source: defaultValues?.source ?? "",
    },
  });

  const handleLocationSelect = async (lat: number, lng: number) => {
    setLatitude(lat);
    setLongitude(lng);

    const currentAddress = form.getValues("address");
    if (!currentAddress?.trim()) {
      try {
        const address = await reverseGeocode(lat, lng);
        if (address) {
          form.setValue("address", address);
        }
      } catch {
        // silently ignore geocoding errors
      }
    }
  };

  const handleSubmit = form.handleSubmit((data) => {
    onSubmit({
      name: data.name,
      industry: data.industry || null,
      size_label: data.size_label || null,
      website: data.website || null,
      phone: data.phone || null,
      email: data.email || null,
      country: data.country || null,
      city: data.city || null,
      address: data.address || null,
      latitude,
      longitude,
      owner_id: defaultValues?.owner_id ?? null,
      status: data.status || "prospect",
      source: data.source || null,
    });
  });

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label>{t("companies.modal.name")}</Label>
        <Input
          {...form.register("name")}
          placeholder={t("companies.modal.namePlaceholder")}
        />
        {form.formState.errors.name && (
          <p className="text-sm text-destructive">
            {form.formState.errors.name.message}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("companies.modal.industry")}</Label>
          <Input
            {...form.register("industry")}
            placeholder={t("companies.modal.industryPlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label>{t("companies.modal.country")}</Label>
          <Input
            {...form.register("country")}
            placeholder={t("companies.modal.country")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>{t("companies.modal.companySize")}</Label>
        <select
          {...form.register("size_label")}
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <option value="">{t("companies.modal.companySizePlaceholder")}</option>
          <option value="small">{t("companies.modal.sizeSmall")}</option>
          <option value="middle">{t("companies.modal.sizeMiddle")}</option>
          <option value="large">{t("companies.modal.sizeLarge")}</option>
        </select>
      </div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>{t("companies.modal.city")}</Label>
          <Input
            {...form.register("city")}
            placeholder={t("companies.modal.cityPlaceholder")}
          />
        </div>
        <div className="space-y-2">
          <Label>{t("companies.modal.phone")}</Label>
          <Input
            {...form.register("phone")}
            placeholder={t("companies.modal.phonePlaceholder")}
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label>{t("companies.modal.email")}</Label>
        <Input
          {...form.register("email")}
          type="email"
          placeholder={t("companies.modal.emailPlaceholder")}
        />
      </div>
      <div className="space-y-2">
        <Label>{t("companies.modal.website")}</Label>
        <Input
          {...form.register("website")}
          placeholder={t("companies.modal.websitePlaceholder")}
        />
      </div>

      {/* Location Picker Map */}
      <div className="space-y-2">
        <Label className="flex items-center gap-1.5">
          <MapPin className="size-3.5" />
          {t("companies.modal.location", { defaultValue: "Location on Map" })}
        </Label>
        <p className="text-xs text-muted-foreground">
          {t("companies.modal.locationHint", {
            defaultValue: "Click on the map to select company location",
          })}
        </p>
        <LocationPickerMap
          height={220}
          latitude={latitude}
          longitude={longitude}
          onLocationSelect={handleLocationSelect}
        />
        {latitude !== null && longitude !== null && (
          <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="size-3.5" />
            <span>
              Location selected: {latitude.toFixed(6)}, {longitude.toFixed(6)}
            </span>
          </div>
        )}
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
