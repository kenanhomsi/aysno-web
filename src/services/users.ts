import { createClient } from "@/lib/supabase/client";
import type { AppUser } from "@/types/database";

export interface PaginatedResponse<T> {
  data: T[];
  count: number | null;
  error: unknown;
}

export async function fetchUsers(): Promise<AppUser[]> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("app_user")
    .select("*")
    .order("full_name");

  if (error) throw error;
  return data ?? [];
}

export async function fetchUsersPaginated(params: {
  offset: number;
  limit: number;
}): Promise<PaginatedResponse<AppUser>> {
  const supabase = createClient();
  const { data, count, error } = await supabase
    .from("app_user")
    .select("*", { count: "exact" })
    .order("full_name")
    .range(params.offset, params.offset + params.limit - 1);

  return { data: data ?? [], count, error };
}

/* ─── Admin CRUD (calls server API routes) ─── */

export interface CreateUserPayload {
  email: string;
  password: string;
  full_name: string;
  role: AppUser["role"];
  can_approve_quotes: boolean;
}

export interface UpdateUserPayload {
  full_name?: string;
  email?: string;
  password?: string;
  role?: AppUser["role"];
  can_approve_quotes?: boolean;
}

export async function adminCreateUser(payload: CreateUserPayload): Promise<AppUser> {
  const res = await fetch("/api/admin/users", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Failed to create user");
  }
  return res.json();
}

export async function adminUpdateUser(
  id: string,
  payload: UpdateUserPayload
): Promise<AppUser> {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Failed to update user");
  }
  return res.json();
}

export async function adminDeleteUser(id: string): Promise<void> {
  const res = await fetch(`/api/admin/users/${id}`, {
    method: "DELETE",
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.error ?? "Failed to delete user");
  }
}
