import { NextResponse } from "next/server";
import { requireApiRole } from "@/lib/rbac";
import { aiClassifyRequestSchema } from "@/lib/validators";
import { classifyInfrastructureIssue } from "@/lib/ai";

export async function POST(request: Request) {
  try {
    const auth = await requireApiRole(["Resident", "Administrator"]);
    if (!auth.ok) return auth.response;

    const body = await request.json();
    const parsed = aiClassifyRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid input." },
        { status: 400 }
      );
    }

    const result = await classifyInfrastructureIssue(parsed.data);
    if (!result.ok) {
      return NextResponse.json(
        {
          status: "manual_review_needed",
          recommendation: null,
          message: result.error,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      status: "completed",
      recommendation: {
        ...result.data,
        recommendation_status: "Pending Administrator Review",
      },
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to classify infrastructure issue.",
      },
      { status: 500 }
    );
  }
}
