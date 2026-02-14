"use client";

import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboardStatsQuery } from "@/queries/dashboard/queries";
import { useAllUsersQuery } from "@/queries/users/queries";
import {
  Building2,
  Users,
  FileText,
  CheckCircle,
  UserCog,
} from "lucide-react";

export default function AdminDashboardPage() {
  const { t } = useTranslation();
  const { data: stats, isLoading: statsLoading } = useDashboardStatsQuery();
  const { data: users, isLoading: usersLoading } = useAllUsersQuery();

  const isLoading = statsLoading || usersLoading;

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">{t("common.loading")}</div>
    );
  }

  const cards = [
    {
      title: t("dashboard.companiesLabel"),
      value: stats?.companies ?? 0,
      hint: t("dashboard.companiesHint"),
      icon: Building2,
    },
    {
      title: t("dashboard.customersLabel"),
      value: stats?.contacts ?? 0,
      hint: t("dashboard.customersHint"),
      icon: Users,
    },
    {
      title: t("dashboard.quotesLabel"),
      value: stats?.quotes ?? 0,
      hint: t("dashboard.quotesHint", { value: stats?.acceptedQuotes ?? 0 }),
      icon: FileText,
    },
    {
      title: "Accepted quotes",
      value: stats?.acceptedQuotes ?? 0,
      hint: "",
      icon: CheckCircle,
    },
    {
      title: t("adminUsers.title"),
      value: users?.length ?? 0,
      hint: "",
      icon: UserCog,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t("adminDashboard.title")}</h1>
        <p className="text-muted-foreground">{t("adminDashboard.subtitle")}</p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((card) => (
          <Card key={card.title}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">
                {card.title}
              </CardTitle>
              <card.icon className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{card.value}</div>
              {card.hint && (
                <p className="text-xs text-muted-foreground">{card.hint}</p>
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
