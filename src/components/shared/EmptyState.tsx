"use client";

import { useTranslation } from "react-i18next";
import { Button } from "@/components/ui/button";
import { Inbox, Plus } from "lucide-react";

interface EmptyStateProps {
  titleKey: string;
  descriptionKey?: string;
  actionLabelKey?: string;
  onAction?: () => void;
  icon?: React.ReactNode;
}

export function EmptyState({
  titleKey,
  descriptionKey,
  actionLabelKey,
  onAction,
  icon,
}: EmptyStateProps) {
  const { t } = useTranslation();

  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/50 p-16 text-center animate-fade-in">
      <div className="mb-6 flex size-20 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        {icon ?? <Inbox className="size-10" strokeWidth={1.5} />}
      </div>
      <h3 className="mb-2 text-lg font-semibold">{t(titleKey)}</h3>
      {descriptionKey && (
        <p className="mb-8 max-w-sm text-sm text-muted-foreground leading-relaxed">
          {t(descriptionKey)}
        </p>
      )}
      {actionLabelKey && onAction && (
        <Button onClick={onAction} className="gap-2">
          <Plus className="size-4" />
          {t(actionLabelKey)}
        </Button>
      )}
    </div>
  );
}
