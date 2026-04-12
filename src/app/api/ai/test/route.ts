import OpenAI from "openai";
import { NextResponse } from "next/server";

const client = new OpenAI();

/**
 * GET /api/ai/test — minimal OpenAI call to verify OPENAI_API_KEY.
 * Logs the full API response in the server terminal (where `next dev` runs).
 */
export async function GET() {
  try {
    console.log("[OpenAI] /api/ai/test request payload:", {
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Reply with exactly: ok" }],
      max_tokens: 16,
    });
    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [{ role: "user", content: "Reply with exactly: ok" }],
      max_tokens: 16,
    });

    console.log("[OpenAI] /api/ai/test — full response:", JSON.stringify(response, null, 2));

    const text = response.choices[0]?.message?.content ?? "";
    return NextResponse.json({
      ok: true,
      reply: text,
      id: response.id,
      model: response.model,
      usage: response.usage,
    });
  } catch (error) {
    console.error("[OpenAI] /api/ai/test failed:", error);
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 },
    );
  }
}
