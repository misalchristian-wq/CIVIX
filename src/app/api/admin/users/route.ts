import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { updateUserRoleSchema } from "@/lib/validators";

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

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = updateUserRoleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid role update." },
        { status: 400 }
      );
    }

    if (parsed.data.user_id === user.id && parsed.data.role !== "Administrator") {
      return NextResponse.json(
        { error: "You cannot remove your own Administrator role." },
        { status: 400 }
      );
    }

    const { data: updated, error } = await supabase
      .from("profiles")
      .update({ role: parsed.data.role })
      .eq("user_id", parsed.data.user_id)
      .select("user_id, name, role, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ user: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update role." },
      { status: 500 }
    );
  }
}
