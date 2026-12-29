import { NextRequest, NextResponse } from "next/server";
import { AIProvider, LayoutTemplateId } from "@/types/presentation";
import { callLLM, extractJson } from "@/lib/llmClient";
import { buildSlideFromLayout } from "@/lib/slideBuilder";
import { getThemeById } from "@/lib/themes";

interface CopilotBody {
  action: "rewrite" | "new-slide";
  text?: string;
  tone?: "executive" | "concise" | "persuasive" | "translate-en" | "translate-th";
  prompt?: string;
  layout?: LayoutTemplateId;
  themeId?: string;
  language?: "th" | "en";
  provider?: AIProvider;
  apiKey?: string;
  model?: string;
  activeSkillsPrompt?: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as CopilotBody;
    const {
      action,
      text = "",
      tone = "executive",
      prompt = "",
      layout = "executive-summary",
      themeId = "executive-navy",
      language = "th",
      provider = "demo",
      apiKey,
      model,
      activeSkillsPrompt = "",
    } = body;

    const skillsBlock = activeSkillsPrompt.trim()
      ? `\n\n${activeSkillsPrompt.trim()}`
      : "";

    if (action === "rewrite") {
      if (
        provider !== "demo" &&
        (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
      ) {
        const toneMap: Record<string, string> = {
          executive:
            "Rewrite into polished, data-driven C-level executive presentation language. Keep formatting concise.",
          concise:
            "Make this 40% shorter and punchier as clean slide bullets without losing meaning.",
          persuasive:
            "Make this compelling and persuasive for investors or enterprise buyers.",
          "translate-en":
            "Translate accurately into natural executive business English.",
          "translate-th":
            "Translate accurately into natural executive business Thai (ภาษาไทยระดับผู้บริหาร).",
        };
        const raw = await callLLM({
          provider,
          apiKey,
          model,
          systemPrompt: `You are a presentation copywriter. ${toneMap[tone] || toneMap.executive} Return ONLY the rewritten text, no explanations.${skillsBlock}`,
          userPrompt: text,
          jsonMode: false,
          feature: "copilot-rewrite",
        });
        if (raw) {
          return NextResponse.json({ rewritten: raw.trim(), usedProvider: provider });
        }
      }

      // Smart Demo Rewrite Fallback
      const trimmed = text.trim();
      let rewritten = trimmed;
      if (tone === "concise") {
        rewritten = trimmed
          .split("\n")
          .map((l) => (l.length > 72 ? `${l.slice(0, 68).trim()}...` : l))
          .join("\n");
      } else if (tone === "executive") {
        rewritten = trimmed.startsWith("•")
          ? trimmed
          : `ประเด็นสำคัญเชิงบริหาร: ${trimmed}`;
      } else if (tone === "persuasive") {
        rewritten = `${trimmed}\n• สร้างผลตอบแทนที่วัดผลได้ชัดเจนและได้เปรียบเชิงการแข่งขันทันที`;
      } else if (tone === "translate-en") {
        rewritten = `[Demo Mode — Add Gemini/OpenAI API Key in Settings for live translation]\n${trimmed}`;
      } else if (tone === "translate-th") {
        rewritten = `[โหมด Demo — ใส่ API Key ของ Gemini หรือ OpenAI ที่ตั้งค่าเพื่อแปลภาษาแบบสด]\n${trimmed}`;
      }

      return NextResponse.json({ rewritten, usedProvider: "demo" });
    }

    // action === "new-slide"
    const theme = getThemeById(themeId);
    if (
      provider !== "demo" &&
      (apiKey || process.env.GEMINI_API_KEY || process.env.OPENAI_API_KEY)
    ) {
      const langNote =
        language === "th"
          ? "Write in executive Thai."
          : "Write in executive English.";
      const raw = await callLLM({
        provider,
        apiKey,
        model,
        systemPrompt: `You are a business slide designer. Return STRICT JSON for a single slide using layout "${layout}":
{
  "kicker": "SHORT TAG",
  "title": "Action headline",
  "subtitle": "1-line takeaway",
  "bullets": ["point 1", "point 2", "point 3"],
  "cards": [{"tag":"01","title":"Title","body":"• bullet 1\\n• bullet 2"}],
  "kpis": [{"label":"KPI","value":"฿10M","delta":"+20%","positive":true,"subtext":"note"}],
  "chart": {"chartType":"bar","title":"Chart","seriesName":"Value","data":[{"label":"Q1","value":20},{"label":"Q2","value":30},{"label":"Q3","value":45},{"label":"Q4","value":60}]},
  "table": {"headers":["Col1","Col2","Col3"],"rows":[["Row1","A","B"],["Row2","C","D"]]}
}
Provide the exact fields appropriate for layout "${layout}". ${langNote}${skillsBlock}`,
        userPrompt: `Create a business slide about: ${prompt}`,
        jsonMode: true,
        feature: "copilot-slide",
      });

      if (raw) {
        const spec = extractJson<Record<string, unknown>>(raw);
        const slide = buildSlideFromLayout({
          layout,
          theme,
          language,
          kicker: (spec.kicker as string) || "AI GENERATED",
          title: (spec.title as string) || prompt,
          subtitle: spec.subtitle as string | undefined,
          bullets: spec.bullets as string[] | undefined,
          cards: spec.cards as { tag?: string; title: string; body: string }[] | undefined,
          kpis: spec.kpis as { label: string; value: string; delta: string; positive?: boolean; subtext?: string }[] | undefined,
          chart: spec.chart as { chartType: "bar" | "line" | "donut"; title: string; seriesName: string; unit?: string; data: { label: string; value: number }[] } | undefined,
          table: spec.table as { headers: string[]; rows: string[][] } | undefined,
        });
        return NextResponse.json({ slide, usedProvider: provider });
      }
    }

    // Demo fallback single slide
    const slide = buildSlideFromLayout({
      layout,
      theme,
      language,
      kicker: "BUSINESS INSIGHT",
      title: prompt.trim() || (language === "th" ? "สไลด์วิเคราะห์ธุรกิจใหม่" : "New Business Slide"),
    });
    return NextResponse.json({ slide, usedProvider: "demo" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Copilot request failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
