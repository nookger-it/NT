import { NextRequest, NextResponse } from "next/server";
import {
  AIProvider,
  FrameworkId,
  LayoutTemplateId,
  OutlineSlideDraft,
  PresentationDeck,
} from "@/types/presentation";
import { callLLM, extractJson } from "@/lib/llmClient";
import {
  buildSmartDemoDeck,
  BUSINESS_FRAMEWORKS,
  generateDefaultOutline,
} from "@/lib/templates";
import { buildSlideFromLayout, BuildSlideInput, uid } from "@/lib/slideBuilder";
import { getThemeById } from "@/lib/themes";

interface GenerateRequestBody {
  mode: "outline" | "deck";
  topic: string;
  context?: string;
  framework: FrameworkId;
  themeId: string;
  language: "th" | "en";
  slideCount?: number;
  outline?: OutlineSlideDraft[];
  provider?: AIProvider;
  apiKey?: string;
  model?: string;
  activeSkillsPrompt?: string;
}

interface LLMSlideSpec {
  layout: LayoutTemplateId;
  kicker?: string;
  title: string;
  subtitle?: string;
  bullets?: string[];
  cards?: { tag?: string; title: string; body: string }[];
  kpis?: {
    label: string;
    value: string;
    delta: string;
    positive?: boolean;
    subtext?: string;
  }[];
  chart?: {
    chartType: "bar" | "line" | "donut";
    title: string;
    seriesName: string;
    unit?: string;
    data: { label: string; value: number }[];
  };
  table?: { headers: string[]; rows: string[][] };
  notes?: string;
}

const VALID_LAYOUTS: LayoutTemplateId[] = [
  "cover",
  "executive-summary",
  "kpi-bento",
  "two-column",
  "chart-insights",
  "financial-table",
  "swot-grid",
  "strategy-matrix",
  "roadmap",
  "competitive-matrix",
  "sales-funnel",
  "pricing-cards",
  "org-chart",
  "closing-cta",
];

function safeLayout(layout: string): LayoutTemplateId {
  return VALID_LAYOUTS.includes(layout as LayoutTemplateId)
    ? (layout as LayoutTemplateId)
    : "executive-summary";
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as GenerateRequestBody;
    const {
      mode,
      topic = "",
      context = "",
      framework = "pitch-deck",
      themeId = "executive-navy",
      language = "th",
      slideCount = 6,
      outline,
      provider = "demo",
      apiKey,
      model,
      activeSkillsPrompt = "",
    } = body;

    const skillsBlock = activeSkillsPrompt.trim()
      ? `\n\n${activeSkillsPrompt.trim()}`
      : "";

    const fw = BUSINESS_FRAMEWORKS.find((f) => f.id === framework) ?? BUSINESS_FRAMEWORKS[0];
    const langInstruction =
      language === "th"
        ? "Write ALL content in crisp, executive Thai business language (ภาษาไทยระดับผู้บริหาร กระชับ มืออาชีพ)."
        : "Write ALL content in crisp, consulting-grade executive English.";

    if (mode === "outline") {
      if (provider !== "demo" && (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)) {
        const systemPrompt = `You are a McKinsey/BCG-level business presentation strategist.
Return STRICT JSON with key "outline": an array of ${Math.min(10, Math.max(4, slideCount))} slides.
Each slide object must have:
- "title": concise slide title
- "layout": one of ${VALID_LAYOUTS.join(", ")} (first slide must be "cover", last slide should be "closing-cta" or "kpi-bento")
- "keyPoints": array of 2 concise bullet summaries.
${langInstruction}${skillsBlock}`;

        const userPrompt = `Framework: ${fw.name} (${fw.tagline})
Business Topic: ${topic}
Additional Context: ${context || "None"}`;

        const raw = await callLLM({
          provider,
          apiKey,
          model,
          systemPrompt,
          userPrompt,
          jsonMode: true,
          feature: "outline",
        });

        if (raw) {
          const parsed = extractJson<{ outline?: { title: string; layout: string; keyPoints?: string[] }[] }>(raw);
          if (parsed?.outline?.length) {
            const mapped: OutlineSlideDraft[] = parsed.outline.map((item) => ({
              id: uid("out"),
              title: item.title || topic,
              layout: safeLayout(item.layout),
              keyPoints: Array.isArray(item.keyPoints) ? item.keyPoints : [],
            }));
            return NextResponse.json({ outline: mapped, usedProvider: provider });
          }
        }
      }

      // Smart Demo Fallback
      const fallback = generateDefaultOutline(framework, topic, language).slice(
        0,
        Math.min(10, Math.max(4, slideCount))
      );
      return NextResponse.json({ outline: fallback, usedProvider: "demo" });
    }

    // mode === "deck"
    if (provider !== "demo" && (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)) {
      const targetOutline =
        outline && outline.length > 0
          ? outline
          : generateDefaultOutline(framework, topic, language);

      const systemPrompt = `You are an elite business presentation architect (inspired by McKinsey, BCG, and top SaaS pitch decks).
Generate a structured business presentation JSON matching the exact slide outline provided.
Return STRICT JSON:
{
  "deckTitle": "string",
  "slides": [
    {
      "layout": "cover | executive-summary | kpi-bento | two-column | chart-insights | financial-table | swot-grid | strategy-matrix | roadmap | closing-cta",
      "kicker": "SHORT UPPERCASE TAG",
      "title": "Action-oriented executive headline",
      "subtitle": "1-sentence takeaway subtitle",
      "bullets": ["concise point 1", "concise point 2", "concise point 3"],
      "cards": [{"tag":"01","title":"Card title","body":"• bullet 1\\n• bullet 2\\n• bullet 3"}],
      "kpis": [{"label":"Metric","value":"฿48M","delta":"+24% YoY","positive":true,"subtext":"short note"}],
      "chart": {"chartType":"bar|line|donut","title":"Chart title","seriesName":"Series","unit":"M","data":[{"label":"Q1","value":25},{"label":"Q2","value":35},{"label":"Q3","value":44},{"label":"Q4","value":58}]},
      "table": {"headers":["Col1","Col2","Col3","Col4"],"rows":[["Row1","10","20","30"]]},
      "notes": "Brief speaker notes"
    }
  ]
}
Rules per layout:
- "executive-summary": provide 3 cards.
- "two-column": provide 2 cards (comparison / problem vs solution).
- "swot-grid": provide 4 cards (S, W, O, T).
- "strategy-matrix": provide 4 cards (Quick Wins, Strategic Bets, Fill-ins, Deprioritize).
- "roadmap": provide 4 cards (Phase 1 to Phase 4).
- "kpi-bento": provide 4 kpis + 1 takeaway bullet.
- "chart-insights": provide chart (4-5 numeric points) + 3 insight bullets.
- "financial-table" or "competitive-matrix": provide table (4-5 columns, 4-5 rows) + 1 footnote bullet.
- "sales-funnel": provide 4 cards (funnel stages with metrics) + 3 insight bullets.
- "pricing-cards": provide 3 cards (Starter, Professional, Enterprise tiers with price in tag).
- "org-chart": provide 4 cards (1 top leader + 3 department heads).
- Keep text crisp so it NEVER overflows slide cards!
${langInstruction}${skillsBlock}`;

      const userPrompt = `Framework: ${fw.name}
Topic: ${topic}
Context: ${context || "None"}
Slide Outline:
${targetOutline
  .map(
    (s, i) =>
      `${i + 1}. [${s.layout}] ${s.title} — ${s.keyPoints.join("; ")}`
  )
  .join("\n")}`;

      const raw = await callLLM({
        provider,
        apiKey,
        model,
        systemPrompt,
        userPrompt,
        jsonMode: true,
        feature: "deck",
      });

      if (raw) {
        const parsed = extractJson<{ deckTitle?: string; slides?: LLMSlideSpec[] }>(raw);
        if (parsed?.slides?.length) {
          const theme = getThemeById(themeId);
          const builtSlides = parsed.slides.map((spec) => {
            const buildInput: BuildSlideInput = {
              layout: safeLayout(spec.layout),
              theme,
              language,
              kicker: spec.kicker,
              title: spec.title,
              subtitle: spec.subtitle,
              bullets: spec.bullets,
              cards: spec.cards,
              kpis: spec.kpis,
              chart: spec.chart,
              table: spec.table,
              notes: spec.notes,
            };
            return buildSlideFromLayout(buildInput);
          });

          const deck: PresentationDeck = {
            id: uid("deck"),
            title: parsed.deckTitle || topic || fw.nameTh,
            subtitle: fw.nameTh,
            framework,
            themeId: theme.id,
            language,
            updatedAt: new Date().toISOString(),
            slides: builtSlides,
          };

          return NextResponse.json({ deck, usedProvider: provider });
        }
      }
    }

    // Smart Demo fallback
    const deck = buildSmartDemoDeck({
      topic,
      framework,
      themeId,
      language,
      outline,
    });
    return NextResponse.json({ deck, usedProvider: "demo" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to generate presentation";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
