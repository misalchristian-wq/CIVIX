import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { updateAssignmentStatusSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole([
      "Maintenance Personnel",
      "Administrator",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase, user, profile } = auth;
    const body = await request.json();
    const parsed = updateAssignmentStatusSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid status update." },
        { status: 400 }
      );
    }

    const { data: assignment, error: fetchError } = await supabase
      .from("maintenance_assignments")
      .select("id, report_id, assigned_to")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !assignment) {
      return NextResponse.json(
        { error: "Maintenance assignment not found." },
        { status: 404 }
      );
    }

    if (
      profile.role === "Maintenance Personnel" &&
      assignment.assigned_to !== user.id
    ) {
      return NextResponse.json(
        { error: "You can only update maintenance tasks assigned to you." },
        { status: 403 }
      );
    }

    const { data: report } = await supabase
      .from("infrastructure_reports")
      .select("id, reporter_id, location, status")
      .eq("id", assignment.report_id)
      .maybeSingle();

    if (!report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    if (report.status === "Resolved") {
      return NextResponse.json(
        {
          error:
            "This maintenance task is already marked Resolved and is locked from further edits.",
        },
        { status: 409 }
      );
    }

    const assignmentPatch: {
      completion_notes?: string;
      completion_image_url?: string | null;
    } = {};

    if (parsed.data.completion_notes !== undefined) {
      assignmentPatch.completion_notes = parsed.data.completion_notes;
    }
    if (parsed.data.completion_image_url !== undefined) {
      assignmentPatch.completion_image_url = parsed.data.completion_image_url;
    }

    if (Object.keys(assignmentPatch).length > 0) {
      const { error: noteError } = await supabase
        .from("maintenance_assignments")
        .update(assignmentPatch)
        .eq("id", id);

      if (noteError) {
        return NextResponse.json({ error: noteError.message }, { status: 400 });
      }
    }

    const { data: updatedReport, error: reportUpdateError } = await supabase
      .from("infrastructure_reports")
      .update({ status: parsed.data.status })
      .eq("id", assignment.report_id)
      .select("*")
      .single();

    if (reportUpdateError) {
      return NextResponse.json(
        { error: reportUpdateError.message },
        { status: 400 }
      );
    }

    await supabase.from("status_history").insert({
      report_id: assignment.report_id,
      changed_by: user.id,
      previous_status: report.status,
      new_status: parsed.data.status,
      notes:
        parsed.data.completion_notes ||
        `Maintenance status updated to ${parsed.data.status}.`,
    });

    await supabase.from("notifications").insert({
      user_id: report.reporter_id,
      report_id: assignment.report_id,
      title: `Report ${parsed.data.status}`,
      message: `Maintenance crew updated your report at "${report.location}" to ${parsed.data.status}.`,
    });

    return NextResponse.json({ report: updatedReport });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to update task status.",
      },
      { status: 500 }
    );
  }
}
