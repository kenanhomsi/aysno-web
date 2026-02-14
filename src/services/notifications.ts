import { createClient } from "@/lib/supabase/client";
import type { Notification } from "@/types/database";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchNotifications(params: {
  userId: string;
  offset: number;
  limit: number;
  unreadOnly?: boolean;
}): Promise<PaginatedResponse<Notification>> {
  const supabase = createClient();
  let query = supabase
    .from("notification")
    .select("*", { count: "exact" })
    .eq("user_id", params.userId);

  if (params.unreadOnly) {
    query = query.is("read_at", null);
  }

  query = query
    .order("created_at", { ascending: false })
    .range(params.offset, params.offset + params.limit - 1);

  const { data, count, error } = await query;
  return { data: data ?? [], count, error };
}

export async function markNotificationRead(id: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("notification")
    .update({ read_at: new Date().toISOString() })
    .eq("id", id);

  if (error) throw error;
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
  const supabase = createClient();
  const { error } = await supabase
    .from("notification")
    .update({ read_at: new Date().toISOString() })
    .eq("user_id", userId)
    .is("read_at", null);

  if (error) throw error;
}
