import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";

export async function GET() {
  try {
    const auth = await requireApiRole([
      "Resident",
      "Administrator",
      "Maintenance Personnel",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase, user, profile } = auth;
    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(25);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // For Administrators, also surface newly submitted reports awaiting verification
    let pendingAlerts: Array<{
      id: string;
      report_id: string;
      title: string;
      message: string;
      created_at: string;
    }> = [];

    if (profile.role === "Administrator") {
      const { data: pendingReports } = await supabase
        .from("infrastructure_reports")
        .select("id, location, suggested_category, suggested_priority, status, created_at")
        .in("status", ["Submitted", "Under Review"])
        .order("created_at", { ascending: false })
        .limit(10);

      pendingAlerts = (pendingReports ?? []).map((r) => ({
        id: `pending-${r.id}`,
        report_id: r.id,
        title:
          r.status === "Submitted"
            ? "New Citizen Report Awaiting Review"
            : "Report Under Review",
        message: `${r.suggested_priority ? `${r.suggested_priority} priority ` : ""}${r.suggested_category ?? "Infrastructure"} issue at "${r.location}".`,
        created_at: r.created_at,
      }));
    }

    return NextResponse.json({
      notifications: data ?? [],
      pendingAlerts,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to load notifications.",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireApiRole([
      "Resident",
      "Administrator",
      "Maintenance Personnel",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = (await request.json().catch(() => ({}))) as { id?: string };

    let query = supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("user_id", user.id);

    if (body.id) {
      query = query.eq("id", body.id);
    } else {
      query = query.eq("is_read", false);
    }

    const { error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to update notifications.",
      },
      { status: 500 }
    );
  }
}
