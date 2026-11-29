import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { classifyInfrastructureIssue } from "@/lib/ai";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const auth = await requireApiRole(["Administrator"]);
    if (!auth.ok) return auth.response;

    const { supabase } = auth;
    const { data: report, error: fetchError } = await supabase
      .from("infrastructure_reports")
      .select("id, location, description, image_url")
      .eq("id", id)
      .maybeSingle();

    if (fetchError || !report) {
      return NextResponse.json(
        { error: "Infrastructure report not found." },
        { status: 404 }
      );
    }

    const aiResult = await classifyInfrastructureIssue({
      location: report.location,
      description: report.description,
      imageUrl: report.image_url,
    });

    if (!aiResult.ok) {
      await supabase
        .from("infrastructure_reports")
        .update({
          ai_reason: aiResult.error,
          ai_status: "manual_review_needed",
        })
        .eq("id", id);

      return NextResponse.json(
        {
          ok: false,
          error: aiResult.error,
        },
        { status: 200 }
      );
    }

    const { data: updated, error: updateError } = await supabase
      .from("infrastructure_reports")
      .update({
        suggested_category: aiResult.data.category,
        suggested_priority: aiResult.data.priority,
        ai_reason: aiResult.data.reason,
        ai_status: "completed",
      })
      .eq("id", id)
      .select("id, suggested_category, suggested_priority, ai_reason, ai_status")
      .single();

    if (updateError) {
      return NextResponse.json(
        { error: updateError.message },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      report: updated,
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to retry AI classification.",
      },
      { status: 500 }
    );
  }
}
