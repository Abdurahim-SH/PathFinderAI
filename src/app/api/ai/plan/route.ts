import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const client = new OpenAI();

export async function POST(req: NextRequest) {
  try {
    const { scholarship, deadline, profile } = await req.json();

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a scholarship preparation strategist. 
Generate exactly 8 preparation tasks for a student applying 
to a scholarship. Work backwards from the deadline. 
Put most urgent/blocking tasks first.

Respond with JSON only:
{
  "tasks": [
    {
      "title": "short task name",
      "priority": "High",
      "dueDate": "15 Apr 2026",
      "description": "one sentence exact instruction",
      "column": "todo"
    }
  ]
}`
        },
        {
          role: 'user',
          content: `Scholarship: ${scholarship}
Deadline: ${deadline}
Student profile: ${JSON.stringify(profile)}

Generate 8 specific tasks. Be very specific — not "write essay" 
but "Write 400-word personal statement focusing on your 
leadership experience". Dates must be before the deadline.`
        }
      ]
    });

    const data = JSON.parse(
      response.choices[0].message.content || '{}'
    );
    return NextResponse.json(data);
  } catch (error) {
    console.error("[AI API] /api/ai/plan failed", error);
    return NextResponse.json(
      { error: 'Failed to generate plan' },
      { status: 500 }
    );
  }
}
