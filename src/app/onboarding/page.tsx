"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select } from "@/components/ui";
import { PremiumAiOverlay } from "@/components/loading-views";
import type { Profile } from "@/lib/types";
import { useApp } from "@/context/app-context";

const PROFILE_KEY = "pathfinder.profile";
const DRAFT_KEY = "pathfinder.onboardingDraft";
const AUTO_RUN_KEY = "pathfinder.autorunMatch";

const TEST_OPTIONS = ["None yet", "IELTS", "TOEFL", "Duolingo", "SAT", "Other"];
const DEGREE_OPTIONS = ["Bachelor", "Master", "MBA", "PhD"];
const NATIONALITY_OPTIONS = [
  "Uzbekistan",
  "Kazakhstan",
  "Kyrgyzstan",
  "Tajikistan",
  "Turkey",
  "India",
  "Pakistan",
  "Nigeria",
  "Other",
];
const STUDY_FIELD_OPTIONS = [
  "Business",
  "Computer Science",
  "Engineering",
  "Data Science",
  "Economics",
  "Medicine",
  "Law",
  "International Relations",
  "Other",
];
const TARGET_COUNTRIES = [
  "UK",
  "Germany",
  "Netherlands",
  "USA",
  "South Korea",
  "EU",
  "Uzbekistan",
  "Any",
];
const START_YEARS = ["2025", "2026", "2027"];

type DraftProfile = {
  fullName: string;
  nationality: string;
  gpa: string;
  fieldOfStudy: string;
  intendedDegree: string;
  testType: string;
  testScore: string;
  targetCountries: string[];
  startYear: string;
  motivation: string;
  bigGoal: string;
  experience: string;
};

const emptyDraft: DraftProfile = {
  fullName: "",
  nationality: "",
  gpa: "",
  fieldOfStudy: "",
  intendedDegree: "",
  testType: "None yet",
  testScore: "",
  targetCountries: [],
  startYear: "",
  motivation: "",
  bigGoal: "",
  experience: "",
};

export default function OnboardingPage() {
  const router = useRouter();
  const { syncProfile, runAiMatch } = useApp();
  const [draft, setDraft] = useState<DraftProfile>(() => {
    if (typeof window === "undefined") return emptyDraft;
    const rawDraft = window.localStorage.getItem(DRAFT_KEY);
    if (!rawDraft) return emptyDraft;
    try {
      const parsed = JSON.parse(rawDraft) as DraftProfile;
      return { ...emptyDraft, ...parsed };
    } catch {
      return emptyDraft;
    }
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const savedProfile = window.localStorage.getItem(PROFILE_KEY);
    if (savedProfile) {
      router.replace("/discover");
    }
  }, [router]);

  useEffect(() => {
    window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
  }, [draft]);

  const scoreTest = useMemo(() => {
    if (draft.testType === "None yet") return [];
    if (!draft.testScore.trim()) return [];
    return [{ test: draft.testType, score: draft.testScore.trim() }];
  }, [draft.testType, draft.testScore]);
  const canDiscover =
    draft.fullName.trim().length > 0 &&
    draft.nationality.trim().length > 0 &&
    draft.fieldOfStudy.trim().length > 0 &&
    draft.intendedDegree.trim().length > 0 &&
    (draft.testType === "None yet" || draft.testScore.trim().length > 0);

  const update = (patch: Partial<DraftProfile>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleDiscover = async () => {
    setError("");
    if (!draft.fullName.trim() || !draft.nationality.trim()) {
      setError("Full Name and Nationality are required.");
      return;
    }
    if (!draft.fieldOfStudy.trim()) {
      setError("Field of Study is required.");
      return;
    }
    if (!draft.intendedDegree) {
      setError("Please select the degree you are applying for.");
      return;
    }
    if (draft.testType !== "None yet" && !draft.testScore.trim()) {
      setError("Please enter your test score.");
      return;
    }
    if (isSubmitting) return;

    setIsSubmitting(true);
    const profile: Profile = {
      fullName: draft.fullName.trim(),
      dateOfBirth: "",
      nationality: draft.nationality.trim(),
      countryOfResidence: draft.nationality.trim(),
      educationLevel: "",
      institution: "",
      gpa: draft.gpa.trim(),
      graduationYear: "",
      fieldOfStudy: draft.fieldOfStudy.trim(),
      testScores: scoreTest,
      intendedDegree: draft.intendedDegree,
      intendedField: draft.fieldOfStudy.trim(),
      targetCountries: draft.targetCountries,
      startYear: draft.startYear,
      motivation: draft.motivation.trim(),
      bigGoal: draft.bigGoal.trim(),
      languages: [],
      experience: draft.experience.trim(),
      goals: draft.bigGoal.trim() || draft.motivation.trim(),
      age: 0,
      country: draft.nationality.trim(),
      degreeLevel: draft.intendedDegree,
    };

    syncProfile(profile);
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    window.localStorage.removeItem(DRAFT_KEY);
    window.localStorage.setItem(AUTO_RUN_KEY, "1");

    try {
      await runAiMatch();
      router.replace("/discover");
    } catch {
      setError("Could not run discover agent right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="pf-page-bg min-h-screen p-3 sm:p-4">
      <div className="pf-page-content mx-auto flex min-h-[calc(100vh-1.5rem)] max-w-[700px] items-center justify-center sm:min-h-[calc(100vh-2rem)]">
        <div className="w-full max-w-[640px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 shadow-[0_12px_40px_rgba(2,6,23,0.22)] sm:p-6 md:p-8">
          <section className="space-y-5">
            <Header
              title="Tell us about yourself"
              subtitle="One quick step so AI can discover your best matches."
            />
            <div className="rounded-xl border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-3.5 py-2.5">
              <p className="text-xs font-medium text-[var(--accent-bright)]">
                Required: Full Name, Nationality, Field of Study, Intended Degree
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-dim)]">
                  Core Details
                </p>
                <Field label="Full Name *">
                  <Input
                    value={draft.fullName}
                    onChange={(e) => update({ fullName: e.target.value })}
                    placeholder="e.g. John Doe"
                    required
                  />
                </Field>
                <Field label="Nationality *">
                  <Select
                    value={draft.nationality}
                    onChange={(e) => update({ nationality: e.target.value })}
                  >
                    <option value="">Select nationality</option>
                    {NATIONALITY_OPTIONS.map((country) => (
                      <option key={country} value={country}>
                        {country}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Field of Study *">
                  <Select
                    value={draft.fieldOfStudy}
                    onChange={(e) => update({ fieldOfStudy: e.target.value })}
                  >
                    <option value="">Select field of study</option>
                    {STUDY_FIELD_OPTIONS.map((field) => (
                      <option key={field} value={field}>
                        {field}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label="Degree you are applying for *">
                  <Select
                    value={draft.intendedDegree}
                    onChange={(e) => update({ intendedDegree: e.target.value })}
                  >
                    <option value="">Select degree</option>
                    {DEGREE_OPTIONS.map((degree) => (
                      <option key={degree} value={degree}>
                        {degree}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <div className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 p-3.5">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--text-dim)]">
                  Optional Preferences
                </p>
                <Field label="Current GPA (optional)">
                  <Input
                    type="number"
                    step="0.01"
                    inputMode="decimal"
                    value={draft.gpa}
                    onChange={(e) => {
                      const raw = e.target.value;
                      if (raw === "" || /^\d*(\.\d{0,2})?$/.test(raw)) {
                        update({ gpa: raw });
                      }
                    }}
                    placeholder="e.g. 3.80"
                  />
                </Field>
                <Field label="Best language test (optional)">
                  <Select
                    value={draft.testType}
                    onChange={(e) => update({ testType: e.target.value, testScore: "" })}
                  >
                    {TEST_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </Select>
                </Field>
                {draft.testType !== "None yet" && (
                  <Field label="Test score">
                    <Input
                      type="number"
                      step="0.01"
                      inputMode="decimal"
                      value={draft.testScore}
                      onChange={(e) => {
                        const raw = e.target.value;
                        if (raw === "" || /^\d*(\.\d{0,2})?$/.test(raw)) {
                          update({ testScore: raw });
                        }
                      }}
                      placeholder="e.g. 7.5"
                    />
                  </Field>
                )}
                <Field label="Target countries (optional)">
                  <div className="flex flex-wrap gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-2">
                    {TARGET_COUNTRIES.map((country) => {
                      const selected = draft.targetCountries.includes(country);
                      return (
                        <button
                          key={country}
                          type="button"
                          onClick={() =>
                            update({
                              targetCountries: selected
                                ? draft.targetCountries.filter((item) => item !== country)
                                : [...draft.targetCountries, country],
                            })
                          }
                          className={[
                            "rounded-md border px-3 py-1.5 text-xs font-medium transition",
                            selected
                              ? "border-[var(--accent)] bg-[var(--accent)]/15 text-[var(--accent-bright)]"
                              : "border-[var(--border)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]",
                          ].join(" ")}
                        >
                          {country}
                        </button>
                      );
                    })}
                  </div>
                  {draft.targetCountries.length > 0 && (
                    <p className="text-xs text-[var(--text-secondary)]">
                      Selected: {draft.targetCountries.length}
                    </p>
                  )}
                </Field>
                <Field label="Start year (optional)">
                  <Select
                    value={draft.startYear}
                    onChange={(e) => update({ startYear: e.target.value })}
                  >
                    <option value="">Select year</option>
                    {START_YEARS.map((year) => (
                      <option key={year} value={year}>
                        {year}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            </div>

            {error && <p className="text-sm text-[var(--red)]">{error}</p>}

            <Button
              className="h-11 w-full text-base font-semibold"
              onClick={handleDiscover}
              disabled={isSubmitting || !canDiscover}
            >
              {isSubmitting ? "Running discover agent..." : "Discover"}
            </Button>
          </section>
        </div>
      </div>

      {isSubmitting && <PremiumAiOverlay variant="match" />}
    </main>
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="space-y-2 border-b border-[var(--border)] pb-3">
      <span className="inline-flex rounded-full border border-[var(--accent)]/35 bg-[var(--accent)]/10 px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-bright)]">
        Onboarding
      </span>
      <h1 className="text-xl font-semibold text-[var(--text-primary)] sm:text-2xl">{title}</h1>
      <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">{label}</p>
      {children}
    </div>
  );
}
