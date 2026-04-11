"use client";

import { useEffect, useMemo, useState } from "react";
import { AiButton, Button, Card, SectionTitle, Select, Textarea } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { EssayReviewResult } from "@/lib/types";

export default function EssayReviewPage() {
  const { plannerItems, scholarships, aiMatchOpportunities, reviewEssay, isPremium, setIsPremium, lastEssayReview } = useApp();
  const [selectedScholarship, setSelectedScholarship] = useState(plannerItems[0]?.scholarshipId ?? "");
  const [essay, setEssay] = useState("");
  const [result, setResult] = useState<EssayReviewResult | null>(null);
  const [lockedModal, setLockedModal] = useState(false);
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
    if (response.locked) {
      setLockedModal(true);
      return;
    }
    setResult(response.result ?? null);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
        <SectionTitle title="Essay Review" subtitle="AI-powered feedback for motivation letters and SOPs." />
        <label className="flex items-center gap-2 text-sm text-zinc-600">
          Demo Premium Toggle
          <input type="checkbox" checked={isPremium} onChange={(e) => setIsPremium(e.target.checked)} />
        </label>
      </div>

      <Card>
        <label className="mb-1 block text-sm text-zinc-600">Scholarship</label>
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
          <p className="mt-2 text-xs text-zinc-500">{chars} characters</p>
          <AiButton className="mt-4 w-full" locked={!isPremium} onClick={onReview}>
            Review Essay (AI)
          </AiButton>
        </Card>

        {result ? (
          <Card className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative h-24 w-24">
                <svg viewBox="0 0 120 120" className="h-24 w-24 -rotate-90">
                  <circle cx="60" cy="60" r="50" stroke="#E4E4E7" strokeWidth="10" fill="none" />
                  <circle
                    cx="60"
                    cy="60"
                    r="50"
                    stroke="#6366F1"
                    strokeWidth="10"
                    fill="none"
                    strokeDasharray={314}
                    strokeDashoffset={314 - (314 * result.overall) / 100}
                    strokeLinecap="round"
                  />
                </svg>
                <div className="absolute inset-0 flex items-center justify-center text-xl font-semibold">{result.overall}</div>
              </div>
              <div>
                <p className="text-sm text-zinc-500">Overall score</p>
                <p className="font-semibold text-zinc-900">Scholarship fit estimate</p>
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
            <p className="text-sm text-zinc-500">Run AI review to see score breakdown and actionable feedback.</p>
          </Card>
        )}
      </div>

      {lockedModal ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <Card className="w-full max-w-md">
            <h3 className="text-lg font-semibold">Premium Feature</h3>
            <p className="mt-2 text-sm text-zinc-600">
              Essay Review is a premium feature. Upgrade to get detailed AI feedback on your applications.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="outline" onClick={() => setLockedModal(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setIsPremium(true);
                  setLockedModal(false);
                }}
              >
                Upgrade
              </Button>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}

function Breakdown({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="mb-1 flex justify-between text-xs text-zinc-600">
        <span>{label}</span>
        <span>{value}/25</span>
      </div>
      <div className="h-2 rounded-full bg-zinc-200">
        <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${(value / 25) * 100}%` }} />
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
    <div className={`rounded-md border-l-4 bg-zinc-50 p-3 ${border}`}>
      <p className="text-sm font-semibold text-zinc-900">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-zinc-600">
        {items.map((item, index) => (
          <li key={index}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
