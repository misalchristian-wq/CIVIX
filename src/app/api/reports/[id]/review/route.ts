import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { reviewReportSchema } from "@/lib/validators";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = reviewReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid review payload." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("infrastructure_reports")
      .select("id, reporter_id, location, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    if (parsed.data.decision === "declined") {
      const declineReason = parsed.data.notes?.trim();
      if (!declineReason) {
        return NextResponse.json(
          {
            error:
              "Please provide a reason explaining why this report is declined.",
          },
          { status: 400 }
        );
      }

      const { data: declined, error: declineError } = await supabase
        .from("infrastructure_reports")
        .update({
          status: "Declined",
          decline_reason: declineReason,
        })
        .eq("id", id)
        .select("*")
        .single();

      if (declineError) {
        return NextResponse.json(
          { error: declineError.message },
          { status: 400 }
        );
      }

      await supabase.from("status_history").insert({
        report_id: id,
        changed_by: user.id,
        previous_status: existing.status,
        new_status: "Declined",
        notes: `Declined by Administrator: ${declineReason}`,
      });

      await supabase.from("notifications").insert({
        user_id: existing.reporter_id,
        report_id: id,
        title: "Report Declined",
        message: `Your report at "${existing.location}" was declined. Reason: ${declineReason}`,
      });

      return NextResponse.json({ report: declined });
    }

    if (!parsed.data.verified_category || !parsed.data.verified_priority) {
      return NextResponse.json(
        {
          error:
            "Verified category and priority are required to accept a report.",
        },
        { status: 400 }
      );
    }

    let assignedLeaderName: string | null = null;
    if (parsed.data.assigned_to) {
      const { data: leader } = await supabase
        .from("profiles")
        .select("user_id, name, role")
        .eq("user_id", parsed.data.assigned_to)
        .maybeSingle();

      if (!leader || leader.role !== "Maintenance Personnel") {
        return NextResponse.json(
          { error: "Assigned user must have the Maintenance Personnel role." },
          { status: 400 }
        );
      }
      assignedLeaderName = leader.name;
    }

    const nextStatus = parsed.data.assigned_to
      ? "Assigned"
      : existing.status === "Submitted"
        ? "Under Review"
        : existing.status;

    const { data: updated, error: updateError } = await supabase
      .from("infrastructure_reports")
      .update({
        verified_category: parsed.data.verified_category,
        verified_priority: parsed.data.verified_priority,
        decline_reason: null,
        status: nextStatus,
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    await supabase.from("status_history").insert({
      report_id: id,
      changed_by: user.id,
      previous_status: existing.status,
      new_status: nextStatus,
      notes:
        parsed.data.notes ||
        `Administrator verified: ${parsed.data.verified_category} (${parsed.data.verified_priority} Priority)${
          assignedLeaderName ? ` and dispatched to ${assignedLeaderName}` : ""
        }.`,
    });

    if (parsed.data.assigned_to && assignedLeaderName) {
      await supabase.from("maintenance_assignments").insert({
        report_id: id,
        assigned_to: parsed.data.assigned_to,
        assigned_by: user.id,
      });

      await supabase.from("notifications").insert([
        {
          user_id: parsed.data.assigned_to,
          report_id: id,
          title: "New Infrastructure Dispatch",
          message: `You have been assigned a ${parsed.data.verified_priority} priority ${parsed.data.verified_category} issue at "${existing.location}".`,
        },
        {
          user_id: existing.reporter_id,
          report_id: id,
          title: "Report Accepted & Dispatched",
          message: `Your report at "${existing.location}" was verified and assigned to ${assignedLeaderName}.`,
        },
      ]);
    } else {
      await supabase.from("notifications").insert({
        user_id: existing.reporter_id,
        report_id: id,
        title: "Report Verified",
        message: `Your report at "${existing.location}" is now Under Review (${parsed.data.verified_category} · ${parsed.data.verified_priority}).`,
      });
    }

    return NextResponse.json({ report: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to review report.",
      },
      { status: 500 }
    );
  }
}
