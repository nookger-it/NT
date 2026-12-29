import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    hasServerOpenAIKey: Boolean(process.env.OPENAI_API_KEY?.trim()),
    defaultGeminiModel: "gemini-3.5-flash",
  });
}
