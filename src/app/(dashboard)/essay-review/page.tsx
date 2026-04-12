"use client";

import { useEffect, useMemo, useState } from "react";
import { AiButton, Button, Card, SectionTitle, Select, Textarea } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { EssayReviewResult } from "@/lib/types";

export default function EssayReviewPage() {
  const { plannerItems, scholarships, aiMatchOpportunities, reviewEssay, lastEssayReview } = useApp();
  const [selectedScholarship, setSelectedScholarship] = useState(plannerItems[0]?.scholarshipId ?? "");
  const [essay, setEssay] = useState("");
  const [result, setResult] = useState<EssayReviewResult | null>(null);
  const chars = essay.length;

  const opportunityById = useMemo(
    () => new Map(aiMatchOpportunities.map((op) => [op.id, op])),
    [aiMatchOpportunities],
  );

  const options = useMemo(
    () =>
      plannerItems.map((item) => {
        const scholarship = scholarships.find((s) => s.id === item.scholarshipId);
        const opportunity = opportunityById.get(item.scholarshipId);
        return {
          id: item.scholarshipId,
          label: scholarship?.name || opportunity?.title || item.scholarshipId,
        };
      }),
    [plannerItems, scholarships, opportunityById],
  );

  useEffect(() => {
    if (!lastEssayReview) return;
    const hydrateId = window.setTimeout(() => {
      setSelectedScholarship(lastEssayReview.scholarshipId);
      setEssay(lastEssayReview.essay);
      setResult(lastEssayReview.result);
    }, 0);
    return () => window.clearTimeout(hydrateId);
  }, [lastEssayReview]);

  const onReview = async () => {
    console.log("[AI] Review Essay clicked", {
      source: "essay-review.submit",
      scholarshipId: selectedScholarship || null,
      essayLength: essay.length,
    });
    const response = await reviewEssay(essay, selectedScholarship);
    console.log("[AI] Review Essay response", response);
    setResult(response.result ?? null);
  };

  return (
    <div className="space-y-5">
      <SectionTitle title="Essay Review" subtitle="AI-powered feedback for motivation letters and SOPs." />

      <Card>
        <label className="mb-1 block text-[11px] uppercase tracking-[0.08em] text-[var(--text-dim)]">Scholarship</label>
        <Select value={selectedScholarship} onChange={(e) => setSelectedScholarship(e.target.value)}>
          {options.length === 0 ? <option value="">Add scholarship in planner first</option> : null}
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </Select>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <Textarea
            rows={18}
            value={essay}
            onChange={(e) => setEssay(e.target.value)}
            placeholder="Write or paste your text here. PathFinder AI will evaluate it against the specific scholarship criteria."
          />
          <p className="mt-2 text-xs text-[var(--text-secondary)]">{chars} characters</p>
          <AiButton className="mt-4 w-full" onClick={onReview}>
            Review Essay (AI)
          </AiButton>
        </Card>

        {result ? (
          <Card className="space-y-4">
            <div className="flex flex-col items-center gap-3 sm:flex-row sm:items-center sm:gap-4">
              <div className="relative h-24 w-24">
                <svg viewBox="0 0 120 120" className="h-24 w-24 -rotate-90">
                  <circle cx="60" cy="60" r="50" stroke="var(--border)" strokeWidth="10" fill="none" />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    stroke="url(#pfScoreGradient)"
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray={314}
                    strokeDashoffset={314 - (314 * result.overall) / 100}
                    strokeLinecap="round"
                  />
                  <defs>
                    <linearGradient id="pfScoreGradient" x1="0%" x2="100%" y1="0%" y2="0%">
                      <stop offset="0%" stopColor="#6366F1" />
                      <stop offset="100%" stopColor="#8B5CF6" />
                    </linearGradient>
                  </defs>
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-4xl font-semibold text-[var(--text-primary)] sm:text-5xl">{result.overall}</div>
              </div>
              <div>
                <p className="text-sm text-[var(--text-secondary)]">Overall score</p>
                <p className="font-semibold text-[var(--text-primary)]">Scholarship fit estimate</p>
              </div>
            </div>

            <Breakdown label="Authenticity & Personal Voice" value={result.authenticity} />
            <Breakdown label="Relevance to Scholarship" value={result.relevance} />
            <Breakdown label="Clarity & Structure" value={result.clarity} />
            <Breakdown label="Motivation & Goals" value={result.motivation} />

            <ListCard title="Strengths" border="border-emerald-400" items={result.strengths} />
            <ListCard title="Areas to Improve" border="border-amber-400" items={result.improvements} />
            <ListCard title="Specific Fixes" border="border-indigo-400" items={result.fixes} />
            <ListCard title="Verdict" border="border-zinc-400" items={[result.verdict]} />
          </Card>
        ) : (
          <Card className="grid place-items-center">
            <p className="text-center text-sm text-[var(--text-secondary)]">Run AI review to see score breakdown and actionable feedback.</p>
          </Card>
        )}
      </div>

    </div>
  );
}

function Breakdown({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-zinc-600">
        <span className="text-[var(--text-secondary)]">{label}</span>
        <span className="text-[var(--text-primary)]">{value}/25</span>
      </div>
      <div className="h-1 rounded-full bg-[var(--border)]">
        <div
          className="h-1 rounded-full bg-gradient-to-r from-[#6366F1] to-[#8B5CF6]"
          style={{ width: `${(value / 25) * 100}%` }}
        />
      </div>
    </div>
  );
}

function ListCard({
  title,
  items,
  border,
}: {
  title: string;
  items: string[];
  border: string;
}) {
  return (
    <div className={`rounded-md border-l-4 bg-[var(--surface-2)] p-3 ${border}`}>
      <p className="text-sm font-semibold text-[var(--text-primary)]">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-[var(--text-secondary)]">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
