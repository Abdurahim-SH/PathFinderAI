import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const client = new OpenAI();

export async function POST(req: NextRequest) {
  try {
    const { essay, scholarship } = await req.json();

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are an expert scholarship essay evaluator 
with 10 years of experience reviewing Chevening, Erasmus, 
Fulbright and similar applications.

Score the essay on exactly 4 criteria, 25 points each.
Be honest and specific. Do not be generous.

Respond with JSON only:
{
  "overall": 78,
  "authenticity": 20,
  "relevance": 18,
  "clarity": 22,
  "motivation": 18,
  "strengths": [
    "specific strength 1",
    "specific strength 2",
    "specific strength 3"
  ],
  "improvements": [
    "specific weakness 1",
    "specific weakness 2",
    "specific weakness 3"
  ],
  "fixes": [
    "exact rewrite suggestion 1",
    "exact rewrite suggestion 2",
    "exact rewrite suggestion 3"
  ],
  "verdict": "one honest sentence about the essay overall"
}`
        },
        {
          role: 'user',
          content: `Scholarship: ${scholarship}

Essay:
${essay}

Evaluate this essay against ${scholarship} specific values 
and requirements. Be specific in feedback.`
        }
      ]
    });

    const data = JSON.parse(
      response.choices[0].message.content || '{}'
    );
    return NextResponse.json(data);
  } catch (error) {
    console.error("[AI API] /api/ai/review failed", error);
    return NextResponse.json(
      { error: 'Failed to review essay' },
      { status: 500 }
    );
  }
}
