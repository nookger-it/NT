import { NextRequest, NextResponse } from "next/server";
import {
  getUsageSummary,
  resetUsageLogs,
  updateUsageBudget,
  UsageBudgetConfig,
} from "@/lib/usageTracker";

export async function GET() {
  const summary = await getUsageSummary();
  return NextResponse.json(summary);
}

export async function PATCH(req: NextRequest) {
  try {
    const body = (await req.json()) as Partial<UsageBudgetConfig>;
    const summary = await updateUsageBudget(body);
    return NextResponse.json(summary);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid budget payload" },
      { status: 400 }
    );
  }
}

export async function DELETE() {
  const summary = await resetUsageLogs();
  return NextResponse.json(summary);
}
