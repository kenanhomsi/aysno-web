import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

const ADMIN_ROLES = ["super-admin", "admin"];

async function assertAdmin(request: NextRequest) {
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
 * POST /api/admin/users
 * Creates a new user (auth + app_user record).
 */
export async function POST(request: NextRequest) {
  const auth = await assertAdmin(request);
  if (auth.error) return auth.error;

  const body = await request.json();
  const { email, password, full_name, role, can_approve_quotes } = body;

  if (!email || !password || !full_name || !role) {
    return NextResponse.json(
      { error: "email, password, full_name, and role are required" },
      { status: 400 }
    );
  }

  const admin = createAdminClient();

  // 1. Create the auth user
  const { data: authData, error: authError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  });

  if (authError) {
    return NextResponse.json({ error: authError.message }, { status: 400 });
  }

  const userId = authData.user.id;

  // 2. Upsert the app_user record (trigger may have already created it)
  const { data: appUser, error: appError } = await admin
    .from("app_user")
    .upsert(
      {
        id: userId,
        full_name,
        role,
        can_approve_quotes: can_approve_quotes ?? false,
      },
      { onConflict: "id" }
    )
    .select()
    .single();

  if (appError) {
    // Rollback: delete the auth user if app_user creation fails
    await admin.auth.admin.deleteUser(userId);
    return NextResponse.json({ error: appError.message }, { status: 500 });
  }

  return NextResponse.json(appUser, { status: 201 });
}
