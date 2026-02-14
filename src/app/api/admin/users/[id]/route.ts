import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_ROLES = ["super-admin", "admin"];

async function assertAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const { data: appUser } = await supabase
    .from("app_user")
    .select("role")
    .eq("id", user.id)
    .single();

  if (!appUser || !ADMIN_ROLES.includes(appUser.role)) {
    return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
  }

  return { user };
}

/**
 * PATCH /api/admin/users/[id]
 * Updates user profile (app_user fields) and optionally auth credentials (email, password).
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const body = await request.json();
  const { email, password, full_name, role, can_approve_quotes } = body;

  const admin = createAdminClient();

  // 1. Update auth user if email or password changed
  const authUpdates: Record<string, unknown> = {};
  if (email) authUpdates.email = email;
  if (password) authUpdates.password = password;

  if (Object.keys(authUpdates).length > 0) {
    const { error: authError } = await admin.auth.admin.updateUserById(id, authUpdates);
    if (authError) {
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }
  }

  // 2. Update app_user record
  const appUpdates: Record<string, unknown> = {};
  if (full_name !== undefined) appUpdates.full_name = full_name;
  if (role !== undefined) appUpdates.role = role;
  if (can_approve_quotes !== undefined) appUpdates.can_approve_quotes = can_approve_quotes;

  if (Object.keys(appUpdates).length > 0) {
    const { data, error } = await admin
      .from("app_user")
      .update(appUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  }

  // If only auth fields changed, fetch and return the app_user
  const { data } = await admin
    .from("app_user")
    .select("*")
    .eq("id", id)
    .single();

  return NextResponse.json(data);
}

/**
 * DELETE /api/admin/users/[id]
 * Deletes a user (auth user + app_user cascade).
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await assertAdmin();
  if (auth.error) return auth.error;

  const { id } = await params;
  const admin = createAdminClient();

  // Delete app_user first (in case there's no cascade)
  await admin.from("app_user").delete().eq("id", id);

  // Delete auth user
  const { error } = await admin.auth.admin.deleteUser(id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
