import { NextRequest, NextResponse } from "next/server";
import { checkBudgetBeforeCall, recordUsage } from "@/lib/usageTracker";

interface ImageGenRequest {
  prompt: string;
  style?:
    | "corporate-photo"
    | "minimal-3d"
    | "abstract-geo"
    | "editorial-flat"
    | "futuristic-data";
  aspect?: "16:9" | "4:3" | "1:1";
  apiKey?: string;
}

const STYLE_DIRECTIVES: Record<string, string> = {
  "corporate-photo":
    "Ultra-clean editorial corporate photography, natural studio lighting, architectural depth, high-end agency quality, crisp focus, no text, no watermark, no logos.",
  "minimal-3d":
    "Sleek minimal 3D isometric business illustration, smooth matte clay and glass materials, soft ambient occlusion lighting, modern SaaS aesthetic, clean background, no text.",
  "abstract-geo":
    "Refined executive abstract geometric background, subtle depth gradients, clean minimalist architectural shapes, ideal for boardroom presentation slides, generous negative space, no text.",
  "editorial-flat":
    "Sophisticated flat vector editorial illustration in Harvard Business Review style, refined limited color palette, clean geometry, crisp business storytelling visual, no text.",
  "futuristic-data":
    "Modern executive AI and enterprise data visualization concept art, luminous clean network light trails on deep navy slate background, sleek high-tech corporate tone, no text.",
};

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as ImageGenRequest;
    const prompt = (body.prompt || "").trim();
    if (!prompt) {
      return NextResponse.json(
        { error: "กรุณาระบุคำอธิบายภาพที่ต้องการสร้าง" },
        { status: 400 }
      );
    }

    const budget = await checkBudgetBeforeCall();
    if (!budget.allowed) {
      return NextResponse.json({ error: budget.reason }, { status: 429 });
    }

    const key = body.apiKey?.trim() || process.env.GEMINI_API_KEY?.trim();
    if (!key) {
      return NextResponse.json(
        {
          error:
            "ไม่พบ Gemini API Key — กรุณาใส่คีย์ในหน้าตั้งค่า (ปุ่มรูปกุญแจ) หรือในไฟล์ .env.local",
        },
        { status: 400 }
      );
    }

    const styleDirective =
      STYLE_DIRECTIVES[body.style || "corporate-photo"] ||
      STYLE_DIRECTIVES["corporate-photo"];
    const aspectHint =
      body.aspect === "1:1"
        ? "Square 1:1 composition."
        : body.aspect === "4:3"
          ? "Landscape 4:3 composition."
          : "Widescreen 16:9 presentation composition.";

    const fullPrompt = `${prompt}\n\nVisual art direction: ${styleDirective} ${aspectHint} IMPORTANT: Do NOT render any text, letters, numbers, or watermarks inside the image.`;

    const modelsToTry = [
      "gemini-3.1-flash-image",
      "gemini-3.1-flash-image-preview",
    ];

    let lastError = "ไม่สามารถสร้างภาพได้";
    const startedAt = Date.now();

    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        key
      )}`;
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [{ text: fullPrompt }],
            },
          ],
          generationConfig: {
            responseModalities: ["TEXT", "IMAGE"],
          },
        }),
      });

      if (!res.ok) {
        const errText = await res.text().catch(() => "");
        lastError = `Gemini Image Error (${res.status}): ${errText.slice(0, 180)}`;
        continue;
      }

      const data = await res.json();
      const parts = (data?.candidates?.[0]?.content?.parts || []) as Array<{
        inlineData?: { mimeType?: string; data?: string };
      }>;
      const imgPart = parts.find((p) => p.inlineData?.data);
      if (imgPart?.inlineData?.data) {
        const mimeType = imgPart.inlineData.mimeType || "image/jpeg";
        const dataUrl = `data:${mimeType};base64,${imgPart.inlineData.data}`;

        const meta = data?.usageMetadata;
        const promptTokens =
          Number(meta?.promptTokenCount) || Math.ceil(fullPrompt.length / 4);
        const completionTokens = Number(meta?.candidatesTokenCount) || 1290;
        const totalTokens =
          Number(meta?.totalTokenCount) || promptTokens + completionTokens;

        await recordUsage({
          provider: "gemini",
          model,
          feature: "ai-image",
          promptTokens,
          completionTokens,
          totalTokens,
          durationMs: Date.now() - startedAt,
        });

        return NextResponse.json({
          dataUrl,
          model,
          tokensUsed: totalTokens,
        });
      }
    }

    return NextResponse.json({ error: lastError }, { status: 500 });
  } catch (error) {
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "สร้างภาพด้วย AI ไม่สำเร็จ",
      },
      { status: 500 }
    );
  }
}
