import { NextResponse } from "next/server";
import { createClient as createStatelessSupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { requireApiRole } from "@/lib/rbac";
import { USER_ROLES } from "@/lib/constants";

const createUserSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters.").max(120),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters.")
    .max(128),
  role: z.enum(USER_ROLES),
});

const updateUserSchema = z.object({
  user_id: z.string().uuid("Invalid user ID."),
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters.")
    .max(120)
    .optional(),
  role: z.enum(USER_ROLES).optional(),
});

const deleteUserSchema = z.object({
  user_id: z.string().uuid("Invalid user ID."),
});

function getPublicSupabaseCredentials() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY;
  return { url, anonKey };
}

export async function GET() {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;
    const { data: profiles, error } = await supabase
      .from("profiles")
      .select("user_id, name, role, created_at")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ users: profiles ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load users." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;
    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user details." },
        { status: 400 }
      );
    }

    const { url, anonKey } = getPublicSupabaseCredentials();
    if (!url || !anonKey) {
      return NextResponse.json(
        { error: "Supabase environment variables are not configured." },
        { status: 500 }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    let newUserId: string | null = null;
    let needsEmailConfirmation = false;

    if (serviceRoleKey) {
      const adminClient = createStatelessSupabaseClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { data: created, error: createError } =
        await adminClient.auth.admin.createUser({
          email: parsed.data.email,
          password: parsed.data.password,
          email_confirm: true,
          user_metadata: { name: parsed.data.name },
        });

      if (createError || !created.user) {
        return NextResponse.json(
          { error: createError?.message ?? "Failed to create account." },
          { status: 400 }
        );
      }
      newUserId = created.user.id;
    } else {
      // Stateless signup client — creates the auth user without affecting the Admin's active session cookie
      const statelessClient = createStatelessSupabaseClient(url, anonKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });

      const { data: signedUp, error: signUpError } =
        await statelessClient.auth.signUp({
          email: parsed.data.email,
          password: parsed.data.password,
          options: {
            data: { name: parsed.data.name },
          },
        });

      if (signUpError || !signedUp.user) {
        return NextResponse.json(
          { error: signUpError?.message ?? "Failed to create account." },
          { status: 400 }
        );
      }

      newUserId = signedUp.user.id;
      needsEmailConfirmation = !signedUp.session;
    }

    // Update the profile row created by handle_new_user() trigger with the admin-selected role & display name
    const { data: updatedProfile, error: profileError } = await supabase
      .from("profiles")
      .update({
        name: parsed.data.name,
        role: parsed.data.role,
      })
      .eq("user_id", newUserId)
      .select("user_id, name, role, created_at")
      .maybeSingle();

    if (profileError) {
      return NextResponse.json(
        {
          error: `Account created in Auth, but profile role update failed: ${profileError.message}`,
        },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        user: updatedProfile ?? {
          user_id: newUserId,
          name: parsed.data.name,
          role: parsed.data.role,
          created_at: new Date().toISOString(),
        },
        needs_email_confirmation: needsEmailConfirmation,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to create account.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user update." },
        { status: 400 }
      );
    }

    if (
      parsed.data.user_id === user.id &&
      parsed.data.role &&
      parsed.data.role !== "Administrator"
    ) {
      return NextResponse.json(
        { error: "You cannot remove your own Administrator role." },
        { status: 400 }
      );
    }

    const patch: { name?: string; role?: (typeof USER_ROLES)[number] } = {};
    if (parsed.data.name !== undefined) patch.name = parsed.data.name;
    if (parsed.data.role !== undefined) patch.role = parsed.data.role;

    if (Object.keys(patch).length === 0) {
      return NextResponse.json(
        { error: "Provide at least a name or role to update." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update(patch)
      .eq("user_id", parsed.data.user_id)
      .select("user_id, name, role, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update user." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json().catch(() => ({}));
    const parsed = deleteUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid user ID." },
        { status: 400 }
      );
    }

    if (parsed.data.user_id === user.id) {
      return NextResponse.json(
        { error: "You cannot delete your own Administrator account." },
        { status: 400 }
      );
    }

    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
    const { url } = getPublicSupabaseCredentials();

    // If service role key is configured, delete cleanly from auth.users (cascades to profiles)
    if (serviceRoleKey && url) {
      const adminClient = createStatelessSupabaseClient(url, serviceRoleKey, {
        auth: { persistSession: false, autoRefreshToken: false },
      });
      const { error: authDeleteError } =
        await adminClient.auth.admin.deleteUser(parsed.data.user_id);
      if (authDeleteError) {
        return NextResponse.json(
          { error: authDeleteError.message },
          { status: 400 }
        );
      }
      return NextResponse.json({ deleted: true, user_id: parsed.data.user_id });
    }

    // Otherwise remove profile row under Admin RLS policy
    const { data: deletedRows, error: deleteError } = await supabase
      .from("profiles")
      .delete()
      .eq("user_id", parsed.data.user_id)
      .select("user_id");

    if (deleteError) {
      return NextResponse.json({ error: deleteError.message }, { status: 400 });
    }

    if (!deletedRows || deletedRows.length === 0) {
      return NextResponse.json(
        {
          error:
            "Could not delete user profile. Run the latest Admin delete policy in supabase/schema.sql (Supabase SQL Editor) and try again.",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({ deleted: true, user_id: parsed.data.user_id });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to delete user." },
      { status: 500 }
    );
  }
}
