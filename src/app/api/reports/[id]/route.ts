import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { updateReportSchema } from "@/lib/validators";
import { classifyInfrastructureIssue } from "@/lib/ai";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole([
      "Resident",
      "Administrator",
      "Maintenance Personnel",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;

    const { data: report, error } = await supabase
      .from("infrastructure_reports")
      .select(
        `
        *,
        reporter:profiles!infrastructure_reports_reporter_id_fkey(name),
        assignments:maintenance_assignments(
          id,
          report_id,
          assigned_to,
          assigned_at,
          completion_notes,
          assignee:profiles!maintenance_assignments_assigned_to_fkey(user_id, name, role)
        )
      `
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    if (!report) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    const { data: history } = await supabase
      .from("status_history")
      .select(
        `
        *,
        actor:profiles!status_history_changed_by_fkey(name, role)
      `
      )
      .eq("report_id", id)
      .order("changed_at", { ascending: true });

    return NextResponse.json({ report, history: history ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load report." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole(["Resident"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = updateReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid update data." },
        { status: 400 }
      );
    }

    const { data: existing, error: fetchError } = await supabase
      .from("infrastructure_reports")
      .select("id, reporter_id, location, description, image_url, status")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !existing) {
      return NextResponse.json({ error: "Report not found." }, { status: 404 });
    }

    if (existing.reporter_id !== user.id || existing.status !== "Submitted") {
      return NextResponse.json(
        {
          error:
            "Only the submitting resident can edit a report while its status is Submitted.",
        },
        { status: 403 }
      );
    }

    const nextLocation = parsed.data.location ?? existing.location;
    const nextDescription = parsed.data.description ?? existing.description;

    const aiResult = await classifyInfrastructureIssue({
      location: nextLocation,
      description: nextDescription,
      imageUrl: existing.image_url,
    });

    const { data: updated, error: updateError } = await supabase
      .from("infrastructure_reports")
      .update({
        location: nextLocation,
        description: nextDescription,
        suggested_category: aiResult.ok ? aiResult.data.category : null,
        suggested_priority: aiResult.ok ? aiResult.data.priority : null,
        ai_reason: aiResult.ok ? aiResult.data.reason : aiResult.error,
        ai_status: aiResult.ok ? "completed" : "manual_review_needed",
      })
      .eq("id", id)
      .select("*")
      .single();

    if (updateError) {
      return NextResponse.json({ error: updateError.message }, { status: 400 });
    }

    return NextResponse.json({ report: updated });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to update report.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole(["Resident", "Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase, user, profile } = auth;

    if (profile.role === "Resident") {
      const { data: existing } = await supabase
        .from("infrastructure_reports")
        .select("id, reporter_id, status")
        .eq("id", id)
        .maybeSingle();

      if (
        !existing ||
        existing.reporter_id !== user.id ||
        existing.status !== "Submitted"
      ) {
        return NextResponse.json(
          {
            error:
              "Residents can only delete their own reports while status is Submitted.",
          },
          { status: 403 }
        );
      }
    }

    const { error } = await supabase
      .from("infrastructure_reports")
      .delete()
      .eq("id", id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to delete report.",
      },
      { status: 500 }
    );
  }
}
