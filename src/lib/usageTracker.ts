import { prisma } from "@/lib/prisma";

export type UsageFeature =
  | "outline"
  | "deck"
  | "copilot-rewrite"
  | "copilot-slide"
  | "raw-data-ingest"
  | "pptx-refresh"
  | "ai-image"
  | "other";

export interface UsageRecord {
  id: string;
  timestamp: string;
  provider: "gemini" | "openai";
  model: string;
  feature: UsageFeature;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedUsd: number;
  estimatedThb: number;
  durationMs: number;
}

export interface UsageBudgetConfig {
  maxTokensLimit: number; // 0 = unlimited
  maxThbLimit: number; // 0 = unlimited
  blockOnLimit: boolean;
  thbPerUsd: number;
}

export interface UsageAggregate {
  calls: number;
  promptTokens: number;
  completionTokens: number;
  totalTokens: number;
  estimatedUsd: number;
  estimatedThb: number;
}

export interface UsageDashboardSummary {
  budget: UsageBudgetConfig;
  today: UsageAggregate;
  allTime: UsageAggregate;
  byModel: (UsageAggregate & { model: string; provider: string })[];
  byFeature: (UsageAggregate & { feature: UsageFeature })[];
  recentLogs: UsageRecord[];
  limitStatus: {
    tokenPct: number;
    thbPct: number;
    exceeded: boolean;
  };
  storage: "supabase" | "memory";
}

const DEFAULT_BUDGET: UsageBudgetConfig = {
  maxTokensLimit: 0,
  maxThbLimit: 0,
  blockOnLimit: false,
  thbPerUsd: 34.5,
};

// Estimated API pricing per 1,000,000 tokens (USD)
const MODEL_PRICING_PER_1M: Record<string, { inUsd: number; outUsd: number }> = {
  "gemini-3.5-flash-lite": { inUsd: 0.075, outUsd: 0.3 },
  "gemini-flash-lite-latest": { inUsd: 0.075, outUsd: 0.3 },
  "gemini-3.5-flash": { inUsd: 0.15, outUsd: 0.6 },
  "gemini-flash-latest": { inUsd: 0.15, outUsd: 0.6 },
  "gemini-3-flash-preview": { inUsd: 0.15, outUsd: 0.6 },
  "gemini-3.1-flash-image": { inUsd: 0.3, outUsd: 2.5 },
  "gemini-3.1-flash-image-preview": { inUsd: 0.3, outUsd: 2.5 },
  "gemini-3.1-pro-preview": { inUsd: 1.25, outUsd: 5.0 },
  "gemini-pro-latest": { inUsd: 1.25, outUsd: 5.0 },
  "gpt-4o-mini": { inUsd: 0.15, outUsd: 0.6 },
  "gpt-4.1-mini": { inUsd: 0.4, outUsd: 1.6 },
  "gpt-4o": { inUsd: 2.5, outUsd: 10.0 },
};

export function estimateCostUsd(
  model: string,
  promptTokens: number,
  completionTokens: number
): number {
  const key = model.toLowerCase().trim();
  const pricing =
    MODEL_PRICING_PER_1M[key] ??
    (key.includes("pro")
      ? { inUsd: 1.25, outUsd: 5.0 }
      : key.includes("lite")
        ? { inUsd: 0.075, outUsd: 0.3 }
        : { inUsd: 0.15, outUsd: 0.6 });

  const usd =
    (promptTokens / 1_000_000) * pricing.inUsd +
    (completionTokens / 1_000_000) * pricing.outUsd;
  return Number(usd.toFixed(6));
}

async function getOrCreateBudget(): Promise<UsageBudgetConfig> {
  try {
    const row = await prisma.usageBudget.findUnique({
      where: { id: "default" },
    });
    if (!row) {
      return { ...DEFAULT_BUDGET };
    }
    return {
      maxTokensLimit: row.maxTokensLimit,
      maxThbLimit: row.maxThbLimit,
      blockOnLimit: row.blockOnLimit,
      thbPerUsd: row.thbPerUsd,
    };
  } catch {
    return { ...DEFAULT_BUDGET };
  }
}

export async function checkBudgetBeforeCall(): Promise<{
  allowed: boolean;
  reason?: string;
}> {
  try {
    const summary = await getUsageSummary();
    if (!summary.budget.blockOnLimit) return { allowed: true };

    if (
      summary.budget.maxTokensLimit > 0 &&
      summary.allTime.totalTokens >= summary.budget.maxTokensLimit
    ) {
      return {
        allowed: false,
        reason: `ใช้โทเคนครบวงเงินที่ตั้งไว้แล้ว (${summary.allTime.totalTokens.toLocaleString()} / ${summary.budget.maxTokensLimit.toLocaleString()} Tokens) — ปรับวงเงินหรือรีเซ็ตได้ที่หน้า Token & Credit Tracker`,
      };
    }
    if (
      summary.budget.maxThbLimit > 0 &&
      summary.allTime.estimatedThb >= summary.budget.maxThbLimit
    ) {
      return {
        allowed: false,
        reason: `ยอดประมาณการครบงบที่ตั้งไว้แล้ว (฿${summary.allTime.estimatedThb.toFixed(
          2
        )} / ฿${summary.budget.maxThbLimit.toFixed(
          2
        )}) — ปรับวงเงินหรือรีเซ็ตได้ที่หน้า Token & Credit Tracker`,
      };
    }
    return { allowed: true };
  } catch {
    return { allowed: true };
  }
}

export async function recordUsage(params: {
  provider: "gemini" | "openai";
  model: string;
  feature: UsageFeature;
  promptTokens: number;
  completionTokens: number;
  totalTokens?: number;
  durationMs: number;
}): Promise<UsageRecord> {
  const budget = await getOrCreateBudget();
  const promptTokens = Math.max(0, Math.round(params.promptTokens));
  const completionTokens = Math.max(0, Math.round(params.completionTokens));
  const totalTokens = Math.max(
    promptTokens + completionTokens,
    Math.round(params.totalTokens ?? promptTokens + completionTokens)
  );
  const estimatedUsd = estimateCostUsd(
    params.model,
    promptTokens,
    completionTokens
  );
  const estimatedThb = Number((estimatedUsd * budget.thbPerUsd).toFixed(4));

  const id = `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  const now = new Date();

  try {
    await prisma.usageLog.create({
      data: {
        id,
        timestamp: now,
        provider: params.provider,
        model: params.model,
        feature: params.feature,
        promptTokens,
        completionTokens,
        totalTokens,
        estimatedUsd,
        estimatedThb,
        durationMs: Math.max(0, Math.round(params.durationMs)),
      },
    });
  } catch {
    // Do not block AI responses if DB temporarily unavailable
  }

  return {
    id,
    timestamp: now.toISOString(),
    provider: params.provider,
    model: params.model,
    feature: params.feature,
    promptTokens,
    completionTokens,
    totalTokens,
    estimatedUsd,
    estimatedThb,
    durationMs: Math.max(0, Math.round(params.durationMs)),
  };
}

function emptyAgg(): UsageAggregate {
  return {
    calls: 0,
    promptTokens: 0,
    completionTokens: 0,
    totalTokens: 0,
    estimatedUsd: 0,
    estimatedThb: 0,
  };
}

function addToAgg(agg: UsageAggregate, r: UsageRecord) {
  agg.calls += 1;
  agg.promptTokens += r.promptTokens;
  agg.completionTokens += r.completionTokens;
  agg.totalTokens += r.totalTokens;
  agg.estimatedUsd = Number((agg.estimatedUsd + r.estimatedUsd).toFixed(6));
  agg.estimatedThb = Number((agg.estimatedThb + r.estimatedThb).toFixed(4));
}

export async function getUsageSummary(): Promise<UsageDashboardSummary> {
  const budget = await getOrCreateBudget();
  let records: UsageRecord[] = [];
  let storage: "supabase" | "memory" = "supabase";

  try {
    const rows = await prisma.usageLog.findMany({
      orderBy: { timestamp: "desc" },
      take: 500,
    });
    records = rows.map((r) => ({
      id: r.id,
      timestamp: r.timestamp.toISOString(),
      provider: r.provider === "openai" ? "openai" : "gemini",
      model: r.model,
      feature: r.feature as UsageFeature,
      promptTokens: r.promptTokens,
      completionTokens: r.completionTokens,
      totalTokens: r.totalTokens,
      estimatedUsd: r.estimatedUsd,
      estimatedThb: r.estimatedThb,
      durationMs: r.durationMs,
    }));
  } catch {
    storage = "memory";
  }

  const todayPrefix = new Date().toISOString().slice(0, 10);
  const today = emptyAgg();
  const allTime = emptyAgg();
  const modelMap = new Map<
    string,
    UsageAggregate & { model: string; provider: string }
  >();
  const featureMap = new Map<
    UsageFeature,
    UsageAggregate & { feature: UsageFeature }
  >();

  for (const r of records) {
    addToAgg(allTime, r);
    if (r.timestamp.startsWith(todayPrefix)) {
      addToAgg(today, r);
    }

    const mKey = `${r.provider}:${r.model}`;
    if (!modelMap.has(mKey)) {
      modelMap.set(mKey, { ...emptyAgg(), model: r.model, provider: r.provider });
    }
    addToAgg(modelMap.get(mKey)!, r);

    if (!featureMap.has(r.feature)) {
      featureMap.set(r.feature, { ...emptyAgg(), feature: r.feature });
    }
    addToAgg(featureMap.get(r.feature)!, r);
  }

  const tokenPct =
    budget.maxTokensLimit > 0
      ? Math.min(
          100,
          Math.round((allTime.totalTokens / budget.maxTokensLimit) * 100)
        )
      : 0;
  const thbPct =
    budget.maxThbLimit > 0
      ? Math.min(
          100,
          Math.round((allTime.estimatedThb / budget.maxThbLimit) * 100)
        )
      : 0;
  const exceeded =
    (budget.maxTokensLimit > 0 && allTime.totalTokens >= budget.maxTokensLimit) ||
    (budget.maxThbLimit > 0 && allTime.estimatedThb >= budget.maxThbLimit);

  return {
    budget,
    today,
    allTime,
    byModel: Array.from(modelMap.values()).sort(
      (a, b) => b.totalTokens - a.totalTokens
    ),
    byFeature: Array.from(featureMap.values()).sort(
      (a, b) => b.totalTokens - a.totalTokens
    ),
    recentLogs: records.slice(0, 40),
    limitStatus: { tokenPct, thbPct, exceeded },
    storage,
  };
}

export async function updateUsageBudget(
  patch: Partial<UsageBudgetConfig>
): Promise<UsageDashboardSummary> {
  const cur = await getOrCreateBudget();
  const next: UsageBudgetConfig = {
    maxTokensLimit:
      typeof patch.maxTokensLimit === "number"
        ? Math.max(0, Math.round(patch.maxTokensLimit))
        : cur.maxTokensLimit,
    maxThbLimit:
      typeof patch.maxThbLimit === "number"
        ? Math.max(0, Number(patch.maxThbLimit))
        : cur.maxThbLimit,
    blockOnLimit:
      typeof patch.blockOnLimit === "boolean"
        ? patch.blockOnLimit
        : cur.blockOnLimit,
    thbPerUsd:
      typeof patch.thbPerUsd === "number" && patch.thbPerUsd > 0
        ? Number(patch.thbPerUsd)
        : cur.thbPerUsd,
  };

  await prisma.usageBudget.upsert({
    where: { id: "default" },
    create: { id: "default", ...next },
    update: next,
  });

  return getUsageSummary();
}

export async function resetUsageLogs(): Promise<UsageDashboardSummary> {
  await prisma.usageLog.deleteMany({});
  return getUsageSummary();
}
