"use client";

import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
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
import { Loader2 } from "lucide-react";
import type { AppUser } from "@/types/database";

const ROLES: { value: AppUser["role"]; label: string }[] = [
  { value: "super-admin", label: "Super Admin" },
  { value: "admin", label: "Admin" },
  { value: "manager", label: "Manager" },
  { value: "sales_rep", label: "Sales Rep" },
  { value: "data_entry", label: "Data Entry" },
];

interface UserFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** If provided, the dialog is in edit mode; otherwise create mode. */
  user?: AppUser | null;
  onSubmit: (data: UserFormData) => void | Promise<void>;
  isLoading?: boolean;
}

export interface UserFormData {
  full_name: string;
  email: string;
  password: string;
  role: AppUser["role"];
  can_approve_quotes: boolean;
}

const INITIAL_FORM: UserFormData = {
  full_name: "",
  email: "",
  password: "",
  role: "sales_rep",
  can_approve_quotes: false,
};

export function UserFormDialog({
  open,
  onOpenChange,
  user,
  onSubmit,
  isLoading = false,
}: UserFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = !!user;

  const [form, setForm] = useState<UserFormData>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof UserFormData, string>>>({});

  // Reset form when dialog opens or user changes
  useEffect(() => {
    if (open) {
      if (user) {
        setForm({
          full_name: user.full_name,
          email: "",
          password: "",
          role: user.role,
          can_approve_quotes: user.can_approve_quotes,
        });
      } else {
        setForm(INITIAL_FORM);
      }
      setErrors({});
    }
  }, [open, user]);

  const validate = (): boolean => {
    const newErrors: Partial<Record<keyof UserFormData, string>> = {};

    if (!form.full_name.trim()) {
      newErrors.full_name = t("adminUsers.form.nameRequired");
    }
    if (!isEdit && !form.email.trim()) {
      newErrors.email = t("adminUsers.form.emailRequired");
    }
    if (!isEdit && !form.password) {
      newErrors.password = t("adminUsers.form.passwordRequired");
    }
    if (!isEdit && form.password && form.password.length < 6) {
      newErrors.password = t("adminUsers.form.passwordTooShort");
    }
    if (isEdit && form.password && form.password.length < 6) {
      newErrors.password = t("adminUsers.form.passwordTooShort");
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    await onSubmit(form);
  };

  const updateField = <K extends keyof UserFormData>(
    key: K,
    value: UserFormData[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  return (
    <Dialog open={open} onOpenChange={isLoading ? undefined : onOpenChange}>
      <DialogContent className="sm:max-w-[480px]">
        <DialogHeader>
          <DialogTitle>
            {isEdit
              ? t("adminUsers.form.editTitle")
              : t("adminUsers.form.addTitle")}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4 py-2">
          {/* Full Name */}
          <div className="space-y-2">
            <Label htmlFor="full_name">{t("adminUsers.form.fullName")}</Label>
            <Input
              id="full_name"
              value={form.full_name}
              onChange={(e) => updateField("full_name", e.target.value)}
              placeholder={t("adminUsers.form.fullNamePlaceholder")}
              disabled={isLoading}
            />
            {errors.full_name && (
              <p className="text-xs text-destructive">{errors.full_name}</p>
            )}
          </div>

          {/* Email */}
          <div className="space-y-2">
            <Label htmlFor="email">
              {t("adminUsers.form.email")}
              {isEdit && (
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  ({t("adminUsers.form.leaveBlank")})
                </span>
              )}
            </Label>
            <Input
              id="email"
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              placeholder={t("adminUsers.form.emailPlaceholder")}
              disabled={isLoading}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email}</p>
            )}
          </div>

          {/* Password */}
          <div className="space-y-2">
            <Label htmlFor="password">
              {t("adminUsers.form.password")}
              {isEdit && (
                <span className="ml-1 text-xs font-normal text-muted-foreground">
                  ({t("adminUsers.form.leaveBlank")})
                </span>
              )}
            </Label>
            <Input
              id="password"
              type="password"
              value={form.password}
              onChange={(e) => updateField("password", e.target.value)}
              placeholder={t("adminUsers.form.passwordPlaceholder")}
              disabled={isLoading}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password}</p>
            )}
          </div>

          {/* Role */}
          <div className="space-y-2">
            <Label>{t("adminUsers.form.role")}</Label>
            <Select
              value={form.role}
              onValueChange={(v) => updateField("role", v as AppUser["role"])}
              disabled={isLoading}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {ROLES.map((r) => (
                  <SelectItem key={r.value} value={r.value}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Can Approve Quotes */}
          <div className="flex items-center gap-3">
            <input
              id="can_approve_quotes"
              type="checkbox"
              checked={form.can_approve_quotes}
              onChange={(e) =>
                updateField("can_approve_quotes", e.target.checked)
              }
              disabled={isLoading}
              className="size-4 rounded border-input accent-primary"
            />
            <Label htmlFor="can_approve_quotes" className="cursor-pointer">
              {t("adminUsers.form.canApproveQuotes")}
            </Label>
          </div>

          <DialogFooter className="gap-2 pt-2 sm:gap-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isLoading}
            >
              {t("common.cancel")}
            </Button>
            <Button type="submit" disabled={isLoading} className="gap-2">
              {isLoading && <Loader2 className="size-4 animate-spin" />}
              {isLoading
                ? t("common.loading")
                : isEdit
                  ? t("common.save")
                  : t("common.add")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
