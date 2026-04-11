import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Profile, Scholarship, TestScore } from "@/lib/types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function parseDeadline(deadline: string) {
  const [day, month, year] = deadline.split(".").map(Number);
  return new Date(year, month - 1, day);
}

export function daysUntil(deadline: string) {
  const diff = parseDeadline(deadline).getTime() - new Date().getTime();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

export function deadlineColor(deadline: string) {
  const days = daysUntil(deadline);
  if (days < 30) return "text-red-500";
  if (days < 90) return "text-amber-500";
  return "text-emerald-600";
}

export function normalizeGpa(gpa: string): number {
  if (!gpa || !gpa.includes("/")) return parseFloat(gpa) || 0;
  const [num, denom] = gpa.split("/").map(parseFloat);
  if (!denom || isNaN(num)) return 0;
  if (denom <= 4.0) return (num / denom) * 100;
  return num;
}

export function deriveLanguages(
  testScores: TestScore[],
  nationality: string,
): string[] {
  const langs: string[] = [];

  if (nationality === "Uzbekistan") langs.push("Uzbek", "Russian");
  else if (nationality === "Kazakhstan") langs.push("Kazakh", "Russian");
  else if (nationality === "Germany") langs.push("German");

  for (const ts of testScores) {
    if (ts.test === "IELTS") {
      const s = parseFloat(ts.score);
      if (s >= 7.0) langs.push("IELTS 7.0+", "English C1", "English B2");
      else if (s >= 6.5) langs.push("IELTS 6.5+", "English B2");
      else if (s >= 5.5) langs.push("English B1");
    } else if (ts.test === "TOEFL") {
      const s = parseFloat(ts.score);
      if (s >= 100) langs.push("English C1", "English B2");
      else if (s >= 79) langs.push("English B2");
    } else if (ts.test === "German") {
      langs.push("German", `German ${ts.score}`);
      if (["B2", "C1", "C2"].includes(ts.score)) langs.push("German B2+");
    }
  }

  return [...new Set(langs)];
}

/** Profile fields sent to AI: fills `languages` from tests + nationality when missing. */
export function buildProfileForAi(profile: Profile): Profile {
  const languages =
    profile.languages?.length
      ? profile.languages
      : deriveLanguages(profile.testScores || [], profile.nationality || "");
  return { ...profile, languages };
}

export type ReadinessBreakdown = {
  label: string;
  value: number;
  max: number;
};

export function calcReadinessBreakdown(profile: Profile): ReadinessBreakdown[] {
  const gpa = normalizeGpa(profile.gpa || "0");
  const hasTests = (profile.testScores || []).length > 0;
  const hasInstitution = !!profile.institution?.trim();
  const hasMotivation = !!(profile.motivation?.trim() || profile.experience?.trim());
  const hasGoal = !!(profile.bigGoal?.trim() || profile.goals?.trim());

  return [
    { label: "Academic Profile (GPA)", value: gpa >= 70 ? 20 : 0, max: 20 },
    { label: "Test Scores", value: hasTests ? 20 : 0, max: 20 },
    { label: "Institution & Education", value: hasInstitution ? 20 : 0, max: 20 },
    { label: "Motivation & Story", value: hasMotivation ? 20 : 0, max: 20 },
    { label: "Vision & Goals", value: hasGoal ? 20 : 0, max: 20 },
  ];
}

export function calcReadinessScore(profile: Profile): {
  score: number;
  tips: string[];
} {
  const breakdown = calcReadinessBreakdown(profile);
  const score = breakdown.reduce((sum, item) => sum + item.value, 0);
  const tips: string[] = [];

  if (breakdown[0].value === 0)
    tips.push(
      "Strengthen your GPA profile or highlight academic achievements.",
    );
  if (breakdown[1].value === 0)
    tips.push(
      "Add an official test score (IELTS, TOEFL, etc.) to improve your scholarship recommendations.",
    );
  if (breakdown[2].value === 0)
    tips.push("Complete your academic background by adding your institution.");
  if (breakdown[3].value === 0)
    tips.push(
      "Write 2–3 sentences about why you want this scholarship.",
    );
  if (breakdown[4].value === 0)
    tips.push("Add your 5-year vision — reviewers look for long-term ambition.");

  return { score, tips: tips.slice(0, 3) };
}

export function calcScholarshipMatch(
  profile: Profile,
  scholarship: Scholarship,
): number {
  let score = 30;

  const field =
    (profile.fieldOfStudy || "") + " " + (profile.intendedField || "");
  const fieldMatches = scholarship.fieldHints.some((hint) =>
    field.toLowerCase().includes(hint.toLowerCase().split("/")[0]),
  );
  if (fieldMatches) score += 35;

  const languages =
    profile.languages?.length
      ? profile.languages
      : deriveLanguages(profile.testScores || [], profile.nationality || "");

  const languageMatch = languages.some((lang) =>
    scholarship.languageHints.includes(lang),
  );
  if (languageMatch) score += 20;

  const gpa = normalizeGpa(profile.gpa || "0");
  if (gpa >= 75) score += 15;

  return Math.min(score, 100);
}
