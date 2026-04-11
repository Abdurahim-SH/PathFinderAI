import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

type ScholarshipBrief = {
  id: string;
  name: string;
  country: string;
  degree: string;
  funding: string;
  deadline: string;
  tags: string[];
  fieldHints: string[];
  languageHints: string[];
};

type ProgramBrief = {
  id: string;
  name: string;
  country: string;
  field: string;
  duration: string;
  funding: string;
  deadline: string;
  tags: string[];
};

type CompetitionBrief = {
  id: string;
  name: string;
  scope: string;
  field: string;
  prize: string;
  deadline: string;
  tags: string[];
};

type FellowshipBrief = {
  id: string;
  name: string;
  country: string;
  focus: string;
  funding: string;
  deadline: string;
  tags: string[];
};

type MatchOpportunity = {
  id: string;
  title?: string;
  provider?: string;
  official_url?: string;
  country?: string;
  category?: string;
  degree_level?: string[];
  funding_type?: string;
  amount_text?: string;
  deadline_raw?: string;
  deadline_iso?: string;
  match_score: number;
  match_reason?: string;
  missing?: string[];
  tags?: string[];
};

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      console.error("[AI API] /api/ai/match missing OPENAI_API_KEY");
      return NextResponse.json({ error: "OPENAI_API_KEY is not configured" }, { status: 503 });
    }
    const client = new OpenAI({ apiKey });

    const body = (await req.json()) as Record<string, unknown>;
    console.log("[AI API] /api/ai/match incoming body:", JSON.stringify(body, null, 2));
    const profile = body.profile;

    const scholarshipsRaw = body.scholarships;
    const programsRaw = body.programs;
    const competitionsRaw = body.competitions;
    const fellowshipsRaw = body.fellowships;

    if (scholarshipsRaw != null && !Array.isArray(scholarshipsRaw)) {
      console.error("[AI API] /api/ai/match 400 Invalid body", {
        reason: "scholarships is not an array",
      });
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    if (programsRaw != null && !Array.isArray(programsRaw)) {
      console.error("[AI API] /api/ai/match 400 Invalid body", {
        reason: "programs is not an array",
      });
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    if (competitionsRaw != null && !Array.isArray(competitionsRaw)) {
      console.error("[AI API] /api/ai/match 400 Invalid body", {
        reason: "competitions is not an array",
      });
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }
    if (fellowshipsRaw != null && !Array.isArray(fellowshipsRaw)) {
      console.error("[AI API] /api/ai/match 400 Invalid body", {
        reason: "fellowships is not an array",
      });
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const scholarshipList = (scholarshipsRaw as ScholarshipBrief[] | undefined) ?? [];
    const programList = (programsRaw as ProgramBrief[] | undefined) ?? [];
    const competitionList = (competitionsRaw as CompetitionBrief[] | undefined) ?? [];
    const fellowshipList = (fellowshipsRaw as FellowshipBrief[] | undefined) ?? [];

    console.log("[AI API] /api/ai/match payload summary:", {
      hasProfile: Boolean(profile),
      scholarshipsCount: Array.isArray(scholarshipList) ? scholarshipList.length : null,
      programsCount: programList.length,
      competitionsCount: competitionList.length,
      fellowshipsCount: fellowshipList.length,
    });

    if (!profile || typeof profile !== "object") {
      console.error("[AI API] /api/ai/match 400 Invalid body", {
        reason: "missing profile",
      });
      return NextResponse.json({ error: "Invalid body" }, { status: 400 });
    }

    const systemContent = `You are PathFinder's scholarship matching agent. Find real active scholarships, programs, competitions and fellowships matching this student profile.

Return JSON only:
{
  "opportunities": [
    {
      "id": "chevening-uk",
      "title": "Chevening Scholarship",
      "provider": "UK Government",
      "official_url": "https://www.chevening.org",
      "country": "UK",
      "category": "scholarship",
      "degree_level": ["master"],
      "funding_type": "full",
      "amount_text": "Full funding ~18,000 per year",
      "deadline_raw": "November 5, 2026",
      "deadline_iso": "2026-11-05",
      "match_score": 85,
      "match_reason": "Business background matches Chevening leadership focus",
      "missing": ["IELTS score"],
      "tags": ["Masters", "Business", "Any nationality"]
    }
  ]
}

Return 12 opportunities. Mix all 4 categories: scholarship, program, competition, fellowship.
Only real verified opportunities. No fake scholarships.`;

    const response = await client.chat.completions.create({
      model: "gpt-4o-mini",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: systemContent,
        },
        {
          role: "user",
          content: JSON.stringify({
            profile,
            scholarships: scholarshipList,
            programs: programList,
            competitions: competitionList,
            fellowships: fellowshipList,
          }),
        },
      ],
    });

    console.log(
      "[OpenAI] /api/ai/match — full completion response:",
      JSON.stringify(response, null, 2),
    );

    const text = response.choices[0]?.message?.content?.trim() || "{}";
    console.log("[OpenAI] /api/ai/match — assistant message (JSON text):", text);
    let parsed: unknown;
    try {
      parsed = JSON.parse(text);
    } catch {
      console.error("[AI API] /api/ai/match invalid JSON from model:", text.slice(0, 500));
      return NextResponse.json({ error: "Invalid model JSON" }, { status: 502 });
    }

    const opportunitiesRaw = (parsed as { opportunities?: unknown }).opportunities;
    if (!Array.isArray(opportunitiesRaw)) {
      return NextResponse.json({ error: "Missing opportunities array" }, { status: 502 });
    }

    const opportunities: MatchOpportunity[] = opportunitiesRaw
      .map((entry) => {
        if (!entry || typeof entry !== "object") return null;
        const id = (entry as { id?: unknown }).id;
        const scoreRaw = (entry as { match_score?: unknown }).match_score;
        const score = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
        if (typeof id !== "string" || id.trim().length === 0 || !Number.isFinite(score)) return null;
        const base = entry as Record<string, unknown>;
        return {
          ...base,
          id,
          match_score: Math.min(100, Math.max(0, Math.round(score))),
        } as MatchOpportunity;
      })
      .filter((v): v is MatchOpportunity => v !== null)
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, 12);

    return NextResponse.json({ opportunities });
  } catch (error) {
    console.error("[AI API] /api/ai/match failed", error);
    return NextResponse.json({ error: "Match failed" }, { status: 500 });
  }
}
