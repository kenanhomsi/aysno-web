"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DatePicker } from "@/components/ui/date-picker";
import type { TableFilterState } from "@/types/api";
import { Search, X } from "lucide-react";

interface FilterBarProps {
  filters: Partial<TableFilterState>;
  onFiltersChange: (filters: Partial<TableFilterState>) => void;
  onApply?: () => void;
  onClear?: () => void;
  searchPlaceholder?: string;
  showDateRange?: boolean;
}

export function FilterBar({
  filters,
  onFiltersChange,
  onApply,
  onClear,
  searchPlaceholder,
  showDateRange = true,
}: FilterBarProps) {
  const { t } = useTranslation();

  const handleSearchChange = (value: string) => {
    onFiltersChange({ ...filters, search: value });
  };

  const handleFromDateChange = (value: string) => {
    onFiltersChange({ ...filters, fromDate: value });
  };

  const handleToDateChange = (value: string) => {
    onFiltersChange({ ...filters, toDate: value });
  };

  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-card p-4 shadow-sm">
      <div className="relative min-w-[200px] flex-1">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          type="search"
          placeholder={searchPlaceholder ?? t("filter.search")}
          value={filters.search ?? ""}
          onChange={(e) => handleSearchChange(e.target.value)}
          className="pl-9"
        />
      </div>
      {showDateRange && (
        <>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {t("filter.fromDate")}
            </Label>
            <DatePicker
              value={filters.fromDate ?? ""}
              onChange={handleFromDateChange}
              placeholder={t("filter.fromDate")}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-muted-foreground">
              {t("filter.toDate")}
            </Label>
            <DatePicker
              value={filters.toDate ?? ""}
              onChange={handleToDateChange}
              placeholder={t("filter.toDate")}
            />
          </div>
        </>
      )}
      {onApply && (
        <Button type="button" onClick={onApply} className="gap-2">
          <Search className="size-4" />
          {t("filter.apply")}
        </Button>
      )}
      {onClear && (
        <Button
          type="button"
          variant="outline"
          onClick={onClear}
          className="gap-2"
        >
          <X className="size-4" />
          {t("filter.clear")}
        </Button>
      )}
    </div>
  );
}
