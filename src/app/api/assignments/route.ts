import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { createAssignmentSchema } from "@/lib/validators";

export async function POST(request: Request) {
  try {
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = createAssignmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid assignment data." },
        { status: 400 }
      );
    }

    const { data: report, error: reportError } = await supabase
      .from("infrastructure_reports")
      .select("id, reporter_id, location, status, verified_category, verified_priority")
      .eq("id", parsed.data.report_id)
      .maybeSingle();

    if (reportError || !report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    if (!report.verified_category || !report.verified_priority) {
      return NextResponse.json(
        {
          error:
            "Administrator must review and verify the category and priority before assigning maintenance personnel.",
        },
        { status: 400 }
      );
    }

    const { data: assignee } = await supabase
      .from("profiles")
      .select("user_id, name, role")
      .eq("user_id", parsed.data.assigned_to)
      .maybeSingle();

    if (!assignee || assignee.role !== "Maintenance Personnel") {
      return NextResponse.json(
        { error: "Selected user must have the Maintenance Personnel role." },
        { status: 400 }
      );
    }

    const { data: assignment, error: assignError } = await supabase
      .from("maintenance_assignments")
      .insert({
        report_id: parsed.data.report_id,
        assigned_to: parsed.data.assigned_to,
        assigned_by: user.id,
      })
      .select("*")
      .single();

    if (assignError) {
      return NextResponse.json({ error: assignError.message }, { status: 400 });
    }

    await supabase
      .from("infrastructure_reports")
      .update({ status: "Assigned" })
      .eq("id", parsed.data.report_id);

    await supabase.from("status_history").insert({
      report_id: parsed.data.report_id,
      changed_by: user.id,
      previous_status: report.status,
      new_status: "Assigned",
      notes: `Assigned to ${assignee.name} (Maintenance Personnel).`,
    });

    await supabase.from("notifications").insert([
      {
        user_id: parsed.data.assigned_to,
        report_id: parsed.data.report_id,
        title: "New Infrastructure Dispatch",
        message: `Assigned ${report.verified_priority} priority ${report.verified_category} task at "${report.location}".`,
      },
      {
        user_id: report.reporter_id,
        report_id: parsed.data.report_id,
        title: "Maintenance Team Assigned",
        message: `Your report at "${report.location}" has been assigned to ${assignee.name}.`,
      },
    ]);

    return NextResponse.json({ assignment }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error ? err.message : "Failed to create assignment.",
      },
      { status: 500 }
    );
  }
}
