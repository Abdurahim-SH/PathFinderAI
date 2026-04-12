"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select, Textarea } from "@/components/ui";
import { PremiumAiOverlay } from "@/components/loading-views";
import { cn } from "@/lib/utils";
import type { Profile } from "@/lib/types";

type Screen = 1 | 2 | 3;

const PROFILE_KEY = "pathfinder.profile";
const DRAFT_KEY = "pathfinder.onboardingDraft";
const AUTO_RUN_KEY = "pathfinder.autorunMatch";

const TEST_OPTIONS = ["None yet", "IELTS", "TOEFL", "Duolingo", "SAT", "Other"];
const DEGREE_OPTIONS = ["Bachelor", "Master", "MBA", "PhD"];
const TARGET_COUNTRIES = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan", "Any"];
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
  const [screen, setScreen] = useState<Screen>(() => {
    if (typeof window === "undefined") return 1;
    const rawDraft = window.localStorage.getItem(DRAFT_KEY);
    if (!rawDraft) return 1;
    try {
      const parsed = JSON.parse(rawDraft) as { screen?: Screen };
      return parsed.screen ?? 1;
    } catch {
      return 1;
    }
  });
  const [draft, setDraft] = useState<DraftProfile>(() => {
    if (typeof window === "undefined") return emptyDraft;
    const rawDraft = window.localStorage.getItem(DRAFT_KEY);
    if (!rawDraft) return emptyDraft;
    try {
      const parsed = JSON.parse(rawDraft) as { draft?: DraftProfile };
      return parsed.draft ?? emptyDraft;
    } catch {
      return emptyDraft;
    }
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const savedProfile = window.localStorage.getItem(PROFILE_KEY);
    if (savedProfile) {
      router.replace("/discover");
    }
  }, [router]);

  useEffect(() => {
    window.localStorage.setItem(
      DRAFT_KEY,
      JSON.stringify({
        screen,
        draft,
      }),
    );
  }, [draft, screen]);

  const scoreTest = useMemo(() => {
    if (draft.testType === "None yet") return [];
    if (!draft.testScore.trim()) return [];
    return [{ test: draft.testType, score: draft.testScore.trim() }];
  }, [draft.testType, draft.testScore]);

  const update = (patch: Partial<DraftProfile>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const goToNext = () => {
    setError("");
    if (screen === 2) {
      if (!draft.fullName.trim() || !draft.nationality.trim()) {
        setError("Full Name and Nationality are required.");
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
    }
    if (screen < 3) setScreen((prev) => (prev + 1) as Screen);
  };

  const finalizeOnboarding = () => {
    setError("");
    if ((draft.motivation || "").trim().length < 30) {
      setError("Please write at least 30 characters for motivation.");
      return;
    }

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

    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
    window.localStorage.removeItem(DRAFT_KEY);
    window.localStorage.setItem(AUTO_RUN_KEY, "1");

    setLoading(true);
    setTimeout(() => {
      router.push("/discover");
    }, 2000);
  };

  const skipOnboarding = () => {
    const emptyProfile = {
      fullName: "",
      dateOfBirth: "",
      nationality: "",
      countryOfResidence: "",
      educationLevel: "",
      institution: "",
      gpa: "",
      graduationYear: "",
      fieldOfStudy: "",
      testScores: [],
      intendedDegree: "",
      intendedField: "",
      targetCountries: [],
      startYear: "",
      motivation: "",
      bigGoal: "",
      skipped: true,
    };
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(emptyProfile));
    window.localStorage.removeItem(DRAFT_KEY);
    router.replace("/discover");
  };

  return (
    <main className="pf-page-bg min-h-screen p-4">
      <div className="pf-page-content mx-auto flex min-h-[calc(100vh-2rem)] max-w-[700px] items-center justify-center">
        <div className="w-full max-w-[600px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
          <div className="mb-5 h-[2px] w-full overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full w-1/3 rounded-full bg-[var(--accent)]" style={{ transform: `translateX(${(screen - 1) * 100}%)` }} />
          </div>
          {/* <div className="mb-2 flex justify-end">
            <button
              type="button"
              onClick={skipOnboarding}
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Skip for now →
            </button>
          </div> */}
          <ProgressDots current={screen} />

          {screen === 1 && (
            <section className="space-y-6 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent)] text-xl font-bold text-white">
                PF
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-[var(--text-primary)]">Welcome to PathFinder</h1>
                <p className="mt-1 text-[var(--accent-bright)]">Your AI scholarship advisor</p>
                <p className="mx-auto mt-3 max-w-md text-sm text-[var(--text-secondary)]">
                  Answer 3 quick questions and we will find your best opportunities immediately.
                </p>
              </div>
              <Button className="h-11 w-full text-base" onClick={() => setScreen(2)}>
                Get Started -&gt;
              </Button>
              <button
                type="button"
                onClick={() => router.push("/profile")}
                className="text-sm text-[var(--text-secondary)] underline underline-offset-2 hover:text-[var(--text-primary)]"
              >
                I already have an account
              </button>
            </section>
          )}

          {screen === 2 && (
            <section className="space-y-4">
              <Header title="Tell us about yourself" subtitle="Step 1 of 2" />
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <Field label="Full Name">
                    <Input
                      value={draft.fullName}
                      onChange={(e) => update({ fullName: e.target.value })}
                      required
                    />
                  </Field>
                  <Field label="Nationality">
                    <Input
                      value={draft.nationality}
                      onChange={(e) => update({ nationality: e.target.value })}
                      placeholder="e.g. Uzbekistan"
                      required
                    />
                  </Field>
                  <Field label="Current GPA">
                    <Input
                      value={draft.gpa}
                      onChange={(e) => update({ gpa: e.target.value })}
                      placeholder="e.g. 87/100 or 3.8/4.0"
                    />
                  </Field>
                  <Field label="Field of Study">
                    <Input
                      value={draft.fieldOfStudy}
                      onChange={(e) => update({ fieldOfStudy: e.target.value })}
                      placeholder="e.g. Business, Computer Science"
                    />
                  </Field>
                  <Field label="Degree you are applying for">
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

                <div className="space-y-3">
                  <Field label="Best language test you have taken">
                    <Select value={draft.testType} onChange={(e) => update({ testType: e.target.value, testScore: "" })}>
                      {TEST_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </Select>
                  </Field>

                  {draft.testType !== "None yet" && (
                    <Field label="Score">
                      <Input
                        type="number"
                        value={draft.testScore}
                        onChange={(e) => update({ testScore: e.target.value })}
                      />
                    </Field>
                  )}

                  <div className="space-y-2">
                    <p className="text-sm font-medium text-zinc-700">Target countries</p>
                    <div className="flex flex-wrap gap-2">
                      {TARGET_COUNTRIES.map((country) => {
                        const selected = draft.targetCountries.includes(country);
                        return (
                          <button
                            key={country}
                            type="button"
                            onClick={() =>
                              update({
                                targetCountries: selected
                                  ? draft.targetCountries.filter((c) => c !== country)
                                  : [...draft.targetCountries, country],
                              })
                            }
                            className={cn(
                              "border px-3 py-1 text-sm transition",
                              selected
                                ? "border-indigo-300 bg-indigo-100 text-indigo-700"
                                : "border-zinc-200 text-zinc-600 hover:bg-zinc-100",
                            )}
                          >
                            {country}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <Field label="Scholarship start year">
                    <Select value={draft.startYear} onChange={(e) => update({ startYear: e.target.value })}>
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

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setScreen(1)}>
                  Back
                </Button>
                <Button onClick={goToNext}>Next -&gt;</Button>
              </div>
            </section>
          )}

          {screen === 3 && (
            <section className="space-y-4">
              <Header title="One last thing" subtitle="Step 2 of 2" />
              <div className="space-y-4">
                <Field label="Why do you want to study abroad?">
                  <Textarea
                    rows={4}
                    value={draft.motivation}
                    onChange={(e) => update({ motivation: e.target.value.slice(0, 300) })}
                    placeholder="I want to study sustainable business in Europe and return to build startups in Uzbekistan"
                  />
                  <p className="mt-1 text-xs text-zinc-500">{draft.motivation.length}/300</p>
                </Field>

                <Field label="In 5 years I want to...">
                  <Input
                    value={draft.bigGoal}
                    onChange={(e) => update({ bigGoal: e.target.value.slice(0, 140) })}
                    placeholder="In 5 years I want to..."
                  />
                </Field>

                <Field label="Work or project experience">
                  <Textarea
                    rows={3}
                    value={draft.experience}
                    onChange={(e) => update({ experience: e.target.value })}
                    placeholder="e.g. Founded ClearPath.uz, Meta Ads specialist"
                  />
                </Field>
              </div>

              {error && <p className="text-sm text-[var(--red)]">{error}</p>}

              <div className="flex items-center justify-between pt-2">
                <Button variant="outline" onClick={() => setScreen(2)}>
                  Back
                </Button>
                <Button onClick={finalizeOnboarding}>Find My Matches -&gt;</Button>
              </div>
            </section>
          )}
        </div>
      </div>

      {loading && (
        <PremiumAiOverlay variant="match" />
      )}
    </main>
  );
}

function ProgressDots({ current }: { current: Screen }) {
  return (
    <div className="mb-6 flex justify-center gap-2">
      {[1, 2, 3].map((step) => (
        <span
          key={step}
          className={cn(
            "h-2.5 w-2.5 rounded-full",
            step <= current ? "bg-[var(--accent)]" : "bg-[var(--border)]",
          )}
        />
      ))}
    </div>
  );
}

function Header({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <div className="border-b border-[var(--border)] pb-3">
      <h1 className="text-xl font-semibold text-[var(--text-primary)]">{title}</h1>
      <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p>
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
