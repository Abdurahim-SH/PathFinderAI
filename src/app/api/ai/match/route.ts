import OpenAI from 'openai';
import { NextRequest, NextResponse } from 'next/server';

const client = new OpenAI();

export async function POST(req: NextRequest) {
  try {
    const { profile } = await req.json();

    const response = await client.chat.completions.create({
      model: 'gpt-4o',
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a scholarship research agent. 
Find real scholarships, programs, competitions and fellowships 
matching the student profile. Return only verified, real opportunities.

Return JSON:
{
  "opportunities": [
    {
      "id": "unique-slug",
      "title": "Scholarship name",
      "provider": "Organization name",
      "official_url": "https://real-url.com",
      "country": "UK",
      "category": "scholarship" or "program" or "competition" or "fellowship",
      "degree_level": ["master"] or ["bachelor","master"] etc,
      "funding_type": "full" or "partial" or "prize",
      "amount_text": "Full funding ~£18,000/year",
      "deadline_raw": "November 5, 2026",
      "deadline_iso": "2026-11-05",
      "match_score": 85,
      "match_reason": "One sentence why this matches the profile",
      "missing": ["IELTS score", "recommendation letter"],
      "is_verified": true,
      "tags": ["Masters", "Business", "Any nationality"]
    }
  ]
}

Return 12-15 opportunities across all 4 categories.
Mix scholarships, programs, competitions, fellowships.
Only include opportunities the student can realistically apply for.`
        },
        {
          role: 'user',
          content: `Student profile:
Name: ${profile.name}
Age: ${profile.age}
Nationality: ${profile.nationality}
GPA: ${profile.gpa}
Field: ${profile.field}
Degree level: ${profile.degree}
Languages/Tests: ${JSON.stringify(profile.testScores)}
Target countries: ${profile.targetCountries}
Goals: ${profile.motivation}

Find the best matching opportunities for this student.
Be specific and only return real, currently active programs.`
        }
      ]
    });

    const data = JSON.parse(
      response.choices[0].message.content || '{}'
    );
    return NextResponse.json(data);
  } catch (error) {
    console.error("[AI API] /api/ai/match failed", error);
    return NextResponse.json(
      { error: 'Failed to find matches' },
      { status: 500 }
    );
  }
}
