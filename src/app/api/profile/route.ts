import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { updateProfileSchema } from "@/lib/validators";

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiRole([
      "Resident",
      "Administrator",
      "Maintenance Personnel",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid profile data." },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from("profiles")
      .update({ name: parsed.data.name })
      .eq("user_id", user.id)
      .select("user_id, name, role, created_at")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ profile: data });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update profile.",
      },
      { status: 500 }
    );
  }
}
