import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

export async function POST(req: NextRequest) {
  try {
    const { essay, scholarship } = await req.json();
    console.log("[AI API] /api/ai/review request payload:", { scholarship, essay });

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are an expert scholarship essay evaluator with 
10 years of experience reviewing applications for 
Chevening, Erasmus Mundus, Fulbright, DAAD and similar 
competitive programs.

Evaluate the essay on exactly 4 criteria, 25 points each.
Be honest. Do not be generous. Committees reject 
AI-sounding, generic essays immediately.

Criteria:
1. Authenticity & Personal Voice (25pts)
   Does it sound like a real specific person?
   Or could anyone have written this?

2. Relevance to Scholarship (25pts)
   Does it address what THIS scholarship values?
   Does the student show they know the program?

3. Clarity & Structure (25pts)
   Clear opening, body, conclusion?
   Every sentence necessary?

4. Motivation & Future Goals (25pts)
   Specific and believable goals?
   Clear why this scholarship, why now, why this person?

Return exactly this JSON, nothing else:
{
  "overall": 74,
  "authenticity": 18,
  "relevance": 20,
  "clarity": 19,
  "motivation": 17,
  "strengths": ["..."],
  "improvements": ["..."],
  "fixes": ["..."],
  "verdict": "..."
}`
        },
        {
          role: 'user',
          content: `Scholarship: ${scholarship}\n\nEssay:\n${essay}\n\nEvaluate this essay against ${scholarship} specific values and requirements.`
        }
      ]
    });

    const raw = response.choices[0].message.content || "{}";
    console.log("[AI API] /api/ai/review OpenAI raw response:", raw);
    const data = JSON.parse(raw);
    console.log("[AI API] /api/ai/review response payload:", data);
    return NextResponse.json(data);
  } catch (error) {
    console.error("[AI API] /api/ai/review failed", error);
    return NextResponse.json(
      { error: 'Failed to review essay' },
      { status: 500 }
    );
  }
}