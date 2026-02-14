import { createClient } from "@/lib/supabase/client";
import type { GetDashboardStatsRpcResponse } from "@/types/rpc";
import type { ActivityEvent, Quote } from "@/types/database";

export type DashboardStats = GetDashboardStatsRpcResponse;

export async function fetchDashboardStats(): Promise<DashboardStats> {
  const supabase = createClient();

  const results = await Promise.all([
    supabase.from("company").select("*", { count: "exact", head: true }),
    supabase.from("contact").select("*", { count: "exact", head: true }),
    supabase.from("quote").select("*", { count: "exact", head: true }),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("company_state", "approved"),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("company_state", "rejected"),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .in("status", ["sent", "pending_approval"]),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("status", "draft"),
    supabase.from("product").select("*", { count: "exact", head: true }),
    supabase.from("invoice").select("*", { count: "exact", head: true }),
    supabase
      .from("quote")
      .select("total_amount")
      .eq("company_state", "approved"),
    // Pipeline counts
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("status", "sent"),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending_approval"),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("status", "approved"),
    supabase
      .from("quote")
      .select("*", { count: "exact", head: true })
      .eq("status", "rejected"),
  ]);

  // Surface any Supabase errors so React Query can handle retries
  const firstError = results.find((r) => r.error);
  if (firstError?.error) {
    throw new Error(
      `Dashboard stats fetch failed: ${firstError.error.message}`
    );
  }

  const [
    companiesRes,
    contactsRes,
    quotesRes,
    acceptedRes,
    lostRes,
    pendingRes,
    draftRes,
    productsRes,
    invoicesRes,
    revenueRes,
    sentRes,
    pendingApprovalRes,
    approvedRes,
    rejectedRes,
  ] = results;

  const totalRevenue =
    revenueRes.data?.reduce(
      (sum, q) => sum + (q.total_amount ?? 0),
      0
    ) ?? 0;

  return {
    companies: companiesRes.count ?? 0,
    contacts: contactsRes.count ?? 0,
    quotes: quotesRes.count ?? 0,
    acceptedQuotes: acceptedRes.count ?? 0,
    lostQuotes: lostRes.count ?? 0,
    pendingQuotes: pendingRes.count ?? 0,
    draftQuotes: draftRes.count ?? 0,
    totalRevenue,
    products: productsRes.count ?? 0,
    invoices: invoicesRes.count ?? 0,
    quotePipeline: {
      draft: draftRes.count ?? 0,
      sent: sentRes.count ?? 0,
      pending_approval: pendingApprovalRes.count ?? 0,
      approved: approvedRes.count ?? 0,
      won: acceptedRes.count ?? 0,
      lost: lostRes.count ?? 0,
      rejected: rejectedRes.count ?? 0,
    },
  };
}

export async function fetchRecentActivity(): Promise<ActivityEvent[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("activity_event")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(8);

  return data ?? [];
}

export async function fetchRecentQuotes(): Promise<Quote[]> {
  const supabase = createClient();
  const { data } = await supabase
    .from("quote")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(5);

  return data ?? [];
}
