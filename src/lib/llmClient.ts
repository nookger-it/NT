import { AIProvider } from "@/types/presentation";
import {
  checkBudgetBeforeCall,
  recordUsage,
  UsageFeature,
} from "@/lib/usageTracker";

interface CallLLMOptions {
  provider: AIProvider;
  apiKey?: string;
  model?: string;
  systemPrompt: string;
  userPrompt: string;
  jsonMode?: boolean;
  feature?: UsageFeature;
}

export async function callLLM(options: CallLLMOptions): Promise<string | null> {
  const {
    provider,
    systemPrompt,
    userPrompt,
    jsonMode = true,
    feature = "other",
  } = options;

  if (provider === "demo") {
    return null;
  }

  const budgetCheck = await checkBudgetBeforeCall();
  if (!budgetCheck.allowed) {
    throw new Error(budgetCheck.reason || "Usage budget limit reached");
  }

  const startedAt = Date.now();

  if (provider === "gemini") {
    const key = options.apiKey?.trim() || process.env.GEMINI_API_KEY;
    if (!key) return null;
    const rawModel = options.model?.trim() || "gemini-3.5-flash";
    const model =
      rawModel === "gemini-2.5-flash" ||
      rawModel === "gemini-2.5-pro" ||
      rawModel === "gemini-2.0-flash"
        ? "gemini-3.5-flash"
        : rawModel;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(key)}`;

    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        contents: [
          {
            role: "user",
            parts: [{ text: userPrompt }],
          },
        ],
        generationConfig: {
          temperature: 0.65,
          ...(jsonMode ? { responseMimeType: "application/json" } : {}),
        },
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Gemini API Error (${res.status}): ${errText.slice(0, 220)}`);
    }

    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const meta = data?.usageMetadata;

    const promptTokens =
      Number(meta?.promptTokenCount) ||
      Math.ceil((systemPrompt.length + userPrompt.length) / 4);
    const completionTokens =
      Number(meta?.candidatesTokenCount) ||
      Math.ceil((typeof text === "string" ? text.length : 0) / 4);
    const totalTokens =
      Number(meta?.totalTokenCount) || promptTokens + completionTokens;

    await recordUsage({
      provider: "gemini",
      model,
      feature,
      promptTokens,
      completionTokens,
      totalTokens,
      durationMs: Date.now() - startedAt,
    });

    return typeof text === "string" ? text : null;
  }

  if (provider === "openai") {
    const key = options.apiKey?.trim() || process.env.OPENAI_API_KEY;
    if (!key) return null;
    const model = options.model?.trim() || "gpt-4o-mini";

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.65,
        ...(jsonMode ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`OpenAI API Error (${res.status}): ${errText.slice(0, 220)}`);
    }

    const data = await res.json();
    const text = data?.choices?.[0]?.message?.content;
    const usage = data?.usage;

    const promptTokens =
      Number(usage?.prompt_tokens) ||
      Math.ceil((systemPrompt.length + userPrompt.length) / 4);
    const completionTokens =
      Number(usage?.completion_tokens) ||
      Math.ceil((typeof text === "string" ? text.length : 0) / 4);
    const totalTokens =
      Number(usage?.total_tokens) || promptTokens + completionTokens;

    await recordUsage({
      provider: "openai",
      model,
      feature,
      promptTokens,
      completionTokens,
      totalTokens,
      durationMs: Date.now() - startedAt,
    });

    return typeof text === "string" ? text : null;
  }

  return null;
}

export function extractJson<T>(raw: string): T {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?/i, "")
    .replace(/```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}
