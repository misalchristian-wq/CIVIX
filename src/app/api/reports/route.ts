import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { createReportSchema } from "@/lib/validators";
import { classifyInfrastructureIssue } from "@/lib/ai";

export async function GET(request: Request) {
  try {
    const auth = await requireApiRole([
      "Resident",
      "Administrator",
      "Maintenance Personnel",
    ]);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;
    const { searchParams } = new URL(request.url);
    const statusFilter = searchParams.get("status");
    const categoryFilter = searchParams.get("category");

    let query = supabase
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
      .order("created_at", { ascending: false });

    if (statusFilter && statusFilter !== "All") {
      query = query.eq("status", statusFilter);
    }
    if (categoryFilter && categoryFilter !== "All") {
      query = query.or(
        `verified_category.eq.${categoryFilter},suggested_category.eq.${categoryFilter}`
      );
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ reports: data ?? [] });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to load reports." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireApiRole(["Resident"]);
    if (!auth.ok) return auth.response;

    const { supabase, user } = auth;
    const body = await request.json();
    const parsed = createReportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid report data." },
        { status: 400 }
      );
    }

    const aiResult = await classifyInfrastructureIssue({
      location: parsed.data.location,
      description: parsed.data.description,
      imageUrl: parsed.data.image_url ?? null,
    });

    const insertPayload = {
      reporter_id: user.id,
      location: parsed.data.location,
      description: parsed.data.description,
      image_url: parsed.data.image_url ?? null,
      latitude: parsed.data.latitude ?? null,
      longitude: parsed.data.longitude ?? null,
      suggested_category: aiResult.ok ? aiResult.data.category : null,
      suggested_priority: aiResult.ok ? aiResult.data.priority : null,
      ai_reason: aiResult.ok ? aiResult.data.reason : aiResult.error,
      ai_status: aiResult.ok ? "completed" : "manual_review_needed",
      status: "Submitted" as const,
    };

    const { data: report, error: insertError } = await supabase
      .from("infrastructure_reports")
      .insert(insertPayload)
      .select("*")
      .single();

    if (insertError || !report) {
      return NextResponse.json(
        { error: insertError?.message ?? "Failed to save report." },
        { status: 400 }
      );
    }

    await supabase.from("status_history").insert({
      report_id: report.id,
      changed_by: user.id,
      previous_status: null,
      new_status: "Submitted",
      notes: aiResult.ok
        ? `Submitted with AI recommendation (${aiResult.data.category} · ${aiResult.data.priority} priority) — Pending Administrator Review.`
        : "Submitted and queued for manual administrator classification.",
    });

    return NextResponse.json(
      {
        report,
        ai_fallback: !aiResult.ok,
        ai_message: aiResult.ok ? null : aiResult.error,
      },
      { status: 201 }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: err instanceof Error ? err.message : "Failed to create report.",
      },
      { status: 500 }
    );
  }
}
