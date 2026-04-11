import OpenAI from "openai";
import { NextRequest, NextResponse } from "next/server";

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const isObjectRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as Record<string, unknown>;
    const selectedScholarship = isObjectRecord(body.selectedScholarship)
      ? body.selectedScholarship
      : null;

    const scholarship =
      typeof body.scholarship === "string"
        ? body.scholarship
        : selectedScholarship && typeof selectedScholarship.name === "string"
          ? selectedScholarship.name
          : "Selected scholarship";

    const deadline =
      typeof body.deadline === "string"
        ? body.deadline
        : selectedScholarship && typeof selectedScholarship.deadline === "string"
          ? selectedScholarship.deadline
          : "Unknown";

    const scholarshipBody =
      typeof body.scholarshipBody === "string"
        ? body.scholarshipBody
        : selectedScholarship && typeof selectedScholarship.body === "string"
          ? selectedScholarship.body
          : "";

    const profile = isObjectRecord(body.profile) ? body.profile : {};
    console.log("[AI API] /api/ai/plan incoming body:", JSON.stringify(body, null, 2));

    const plannerAgentInput = {
      scholarship,
      deadline,
      scholarshipBody: scholarshipBody || "Not provided",
      profile,
      selectedScholarship,
    };
    console.log(
      "[AI API] /api/ai/plan planner agent input:",
      JSON.stringify(plannerAgentInput, null, 2),
    );

    const response = await client.chat.completions.create({
      model: "gpt-4o",
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content: `You are PathFinder's planner agent and preparation strategist.
Generate exactly 8 preparation tasks for a student
applying to a scholarship. Work backwards from deadline.
Most urgent blocking tasks come first.
Be extremely specific in descriptions.

Return JSON only:
{
  "tasks": [
    {
      "title": "task name under 60 chars",
      "priority": "High",
      "dueDate": "15 Apr 2026",
      "description": "one specific sentence of exactly what to do",
      "column": "todo"
    }
  ]
}

Priority must be High, Medium or Low exactly.
All dates must be before the scholarship deadline.
Column must always be todo.`
        },
        {
          role: "user",
          content: `Selected scholarship: ${scholarship}
Deadline: ${deadline}
Scholarship details/body: ${scholarshipBody || "Not provided"}
Student profile: ${JSON.stringify(profile, null, 2)}

Generate 8 specific preparation tasks for this student.`
        }
      ]
    });

    console.log("[OpenAI] /api/ai/plan response:", {
      id: response.id,
      model: response.model,
      usage: response.usage,
      content: response.choices[0]?.message?.content,
    });

    const data = JSON.parse(response.choices[0].message.content || "{}");
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("[AI API] /api/ai/plan failed", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to generate plan" },
      { status: 500 },
    );
  }
}
