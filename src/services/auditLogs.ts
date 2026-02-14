import { createClient } from "@/lib/supabase/client";
import type { AuditLog } from "@/types/database";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchAuditLogs(params: {
  offset: number;
  limit: number;
}): Promise<PaginatedResponse<AuditLog>> {
  const supabase = createClient();
  const { data, count, error } = await supabase
    .from("audit_log")
    .select("*", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(params.offset, params.offset + params.limit - 1);

  return { data: data ?? [], count, error };
}
