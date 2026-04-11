"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Input, Select, Textarea } from "@/components/ui";
import { useApp } from "@/context/app-context";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

type SectionId = "personal" | "academic" | "tests" | "goals";
type ScoreSectionId = "personal" | "academic" | "tests" | "goals";

const MENU_ITEMS: { id: SectionId; label: string }[] = [
  { id: "personal", label: "Personal Info" },
  { id: "academic", label: "Academic Background" },
  { id: "tests", label: "Test Scores" },
  { id: "goals", label: "Goals & Preferences" },
];

const EDUCATION_LEVELS = [
  "High School",
  "Bachelor in progress",
  "Bachelor completed",
  "Master in progress",
  "Master completed",
];

const GRADUATION_YEARS = Array.from({ length: 9 }, (_, i) => String(2020 + i));
const TEST_TYPES = ["IELTS", "TOEFL", "Duolingo", "SAT", "GRE", "GMAT", "German", "French", "Other"];
const DEGREE_OPTIONS = ["Bachelor", "Master", "MBA", "PhD", "Short Course", "Fellowship"];
const TARGET_COUNTRIES = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan", "Any"];
const START_YEARS = ["2025", "2026", "2027", "2028"];

const MOTIVATION_MAX = 300;
const GOAL_MAX = 140;
const LS_PROFILE_KEY = "pathfinder.profile";

export default function ProfilePage() {
  const { profile } = useApp();
  const [activeSection, setActiveSection] = useState<SectionId | "billing">("personal");
  const [form, setForm] = useState<Profile>(profile);
  const [showSaved, setShowSaved] = useState(false);
  const [showBillingToast, setShowBillingToast] = useState(false);
  const [showAddScore, setShowAddScore] = useState(false);
  const [draftTestType, setDraftTestType] = useState("IELTS");
  const [draftScore, setDraftScore] = useState("");

  const sectionRefs = useRef<Record<SectionId | "billing", HTMLDivElement | null>>({
    personal: null,
    academic: null,
    tests: null,
    goals: null,
    billing: null,
  });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef("");

  const update = (patch: Partial<Profile>) => {
    setForm((prev) => ({ ...prev, ...patch }));
  };

  useEffect(() => {
    const serialized = JSON.stringify(form);
    if (serialized === lastSavedRef.current) return;
    lastSavedRef.current = serialized;
    window.localStorage.setItem(LS_PROFILE_KEY, serialized);
    const showTimer = setTimeout(() => setShowSaved(true), 0);
    if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => setShowSaved(false), 2000);
    return () => {
      clearTimeout(showTimer);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
    };
  }, [form]);

  const scores = useMemo(() => {
    const namePoints = form.fullName.trim() ? 10 : 0;
    const academicCorePoints =
      form.educationLevel.trim() &&
      form.institution.trim() &&
      form.fieldOfStudy.trim() &&
      form.graduationYear.trim()
        ? 20
        : 0;
    const gpaPoints = form.gpa.trim() ? 10 : 0;
    const testPoints = form.testScores.length > 0 ? 30 : 0;
    const goalsPoints =
      form.intendedDegree.trim() &&
      form.intendedField.trim() &&
      form.startYear.trim() &&
      form.motivation.trim() &&
      form.bigGoal.trim() &&
      form.targetCountries.length > 0
        ? 30
        : 0;

    const total = namePoints + academicCorePoints + gpaPoints + testPoints + goalsPoints;
    const sectionPoints: Record<ScoreSectionId, { value: number; max: number }> = {
      personal: { value: namePoints, max: 10 },
      academic: { value: academicCorePoints + gpaPoints, max: 30 },
      tests: { value: testPoints, max: 30 },
      goals: { value: goalsPoints, max: 30 },
    };

    return { total, sectionPoints };
  }, [form]);

  const weakestSection = useMemo(() => {
    const ordered = (Object.entries(scores.sectionPoints) as [ScoreSectionId, { value: number; max: number }][]).sort(
      (a, b) => a[1].value / a[1].max - b[1].value / b[1].max,
    );
    return ordered[0][0];
  }, [scores.sectionPoints]);

  const jumpToSection = (section: SectionId | "billing") => {
    setActiveSection(section);
    requestAnimationFrame(() => {
      sectionRefs.current[section]?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const addScore = () => {
    if (!draftScore.trim()) return;
    update({
      testScores: [...form.testScores, { test: draftTestType, score: draftScore.trim() }],
    });
    setDraftScore("");
    setShowAddScore(false);
  };

  const removeScore = (idx: number) => {
    update({ testScores: form.testScores.filter((_, i) => i !== idx) });
  };

  const onUpgradeClick = () => {
    setShowBillingToast(true);
    setTimeout(() => setShowBillingToast(false), 2000);
  };

  const motivationLen = form.motivation.length;
  const goalLen = form.bigGoal.length;

  return (
    <div className="bg-[#FAFAFA]">
      <div className="mx-auto flex max-w-6xl gap-6 px-4 py-6 md:px-6">
        <aside className="w-[200px] shrink-0 space-y-4">
          <nav className="hidden flex-col md:flex">
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSection(item.id)}
                className={cn(
                  "border-l-2 px-3 py-2 text-left text-sm transition",
                  activeSection === item.id
                    ? "border-indigo-500 bg-indigo-50 text-indigo-600"
                    : "border-transparent text-zinc-600 hover:bg-zinc-100",
                )}
              >
                {item.label}
              </button>
            ))}
            <div className="my-2 border-t border-zinc-200" />
            <button
              type="button"
              onClick={() => jumpToSection("billing")}
              className={cn(
                "border-l-2 px-3 py-2 text-left text-sm transition",
                activeSection === "billing"
                  ? "border-indigo-500 bg-indigo-50 text-indigo-600"
                  : "border-transparent text-zinc-600 hover:bg-zinc-100",
              )}
            >
              Billing
            </button>
          </nav>

          <div className="no-scrollbar -mx-1 flex gap-2 overflow-x-auto px-1 md:hidden">
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSection(item.id)}
                className={cn(
                  "whitespace-nowrap border-b-2 px-2 py-1.5 text-sm",
                  activeSection === item.id
                    ? "border-indigo-500 text-indigo-600"
                    : "border-transparent text-zinc-500",
                )}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => jumpToSection("billing")}
              className={cn(
                "whitespace-nowrap border-b-2 px-2 py-1.5 text-sm",
                activeSection === "billing"
                  ? "border-indigo-500 text-indigo-600"
                  : "border-transparent text-zinc-500",
              )}
            >
              Billing
            </button>
          </div>

          <button
            type="button"
            onClick={() => jumpToSection(weakestSection)}
            className="w-full border border-zinc-200 bg-white p-3 text-left"
          >
            <p className="text-xs font-medium text-zinc-500">Profile Score</p>
            <div className="mt-2 flex items-center gap-3">
              <MiniScore value={scores.total} />
              <p className="text-xs text-zinc-600">{scores.total} / 100</p>
            </div>
          </button>
        </aside>

        <main className="relative min-h-[620px] flex-1 bg-white px-4 py-5 md:px-8">
          <div
            className={cn(
              "absolute right-6 top-5 flex items-center gap-1.5 text-xs text-emerald-600 transition-opacity",
              showSaved ? "opacity-100" : "opacity-0",
            )}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Saved
          </div>
          <div
            className={cn(
              "absolute right-6 top-10 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs text-emerald-700 transition-opacity",
              showBillingToast ? "opacity-100" : "opacity-0",
            )}
          >
            Coming soon! Full access is free during our beta.
          </div>

          {activeSection === "personal" && (
            <section
              ref={(el) => {
                sectionRefs.current.personal = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-zinc-200 pb-3">
                <h1 className="text-xl font-semibold text-zinc-900">Personal Info</h1>
                <p className="mt-1 text-sm text-zinc-500">Basic information about you</p>
              </header>

              <Field label="Full Name">
                <Input value={form.fullName} onChange={(e) => update({ fullName: e.target.value })} />
              </Field>

              <Field label="Date of Birth">
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => update({ dateOfBirth: e.target.value })}
                />
              </Field>

              <Field label="Nationality">
                <Input value={form.nationality} onChange={(e) => update({ nationality: e.target.value })} />
              </Field>

              <Field label="Country of Residence">
                <Input
                  value={form.countryOfResidence}
                  onChange={(e) => update({ countryOfResidence: e.target.value })}
                />
              </Field>
            </section>
          )}

          {activeSection === "academic" && (
            <section
              ref={(el) => {
                sectionRefs.current.academic = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-zinc-200 pb-3">
                <h1 className="text-xl font-semibold text-zinc-900">Academic Background</h1>
                <p className="mt-1 text-sm text-zinc-500">Your education history</p>
              </header>

              <Field label="Education Level">
                <Select
                  value={form.educationLevel}
                  onChange={(e) => update({ educationLevel: e.target.value })}
                >
                  <option value="">Select level</option>
                  {EDUCATION_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Institution Name">
                <Input value={form.institution} onChange={(e) => update({ institution: e.target.value })} />
              </Field>

              <Field label="Field of Study">
                <Input value={form.fieldOfStudy} onChange={(e) => update({ fieldOfStudy: e.target.value })} />
              </Field>

              <Field label="GPA">
                <Input
                  value={form.gpa}
                  onChange={(e) => update({ gpa: e.target.value })}
                  placeholder="e.g. 87/100 or 3.8/4.0"
                />
              </Field>

              <Field label="Graduation Year">
                <Select
                  value={form.graduationYear}
                  onChange={(e) => update({ graduationYear: e.target.value })}
                >
                  <option value="">Select year</option>
                  {GRADUATION_YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </Field>
            </section>
          )}

          {activeSection === "tests" && (
            <section
              ref={(el) => {
                sectionRefs.current.tests = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-zinc-200 pb-3">
                <h1 className="text-xl font-semibold text-zinc-900">Test Scores</h1>
                <p className="mt-1 text-sm text-zinc-500">Official language and academic test results</p>
              </header>

              {form.testScores.length === 0 ? (
                <div className="border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  No test scores added. Most international scholarships require a language certificate.
                  Consider taking IELTS or Duolingo.
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setShowAddScore((prev) => !prev)}
                className="border border-indigo-500 px-3 py-1.5 text-sm font-medium text-indigo-600"
              >
                + Add Score
              </button>

              {showAddScore ? (
                <div className="grid gap-2 border border-zinc-200 p-3 md:grid-cols-[1fr_1fr_auto]">
                  <Select value={draftTestType} onChange={(e) => setDraftTestType(e.target.value)}>
                    {TEST_TYPES.map((test) => (
                      <option key={test} value={test}>
                        {test}
                      </option>
                    ))}
                  </Select>
                  <Input
                    type="number"
                    value={draftScore}
                    onChange={(e) => setDraftScore(e.target.value)}
                    placeholder="Enter score"
                  />
                  <button
                    type="button"
                    onClick={addScore}
                    className="bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-600"
                  >
                    Add
                  </button>
                </div>
              ) : null}

              <div className="flex flex-wrap gap-2">
                {form.testScores.map((item, idx) => (
                  <button
                    key={`${item.test}-${idx}`}
                    type="button"
                    onClick={() => removeScore(idx)}
                    className="bg-indigo-500 px-3 py-1 text-sm text-white"
                  >
                    {item.test} {item.score} ×
                  </button>
                ))}
              </div>
            </section>
          )}

          {activeSection === "goals" && (
            <section
              ref={(el) => {
                sectionRefs.current.goals = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-zinc-200 pb-3">
                <h1 className="text-xl font-semibold text-zinc-900">Goals & Preferences</h1>
                <p className="mt-1 text-sm text-zinc-500">What you are looking for</p>
              </header>

              <Field label="Intended Degree">
                <Select
                  value={form.intendedDegree}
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

              <Field label="Intended Field of Study">
                <Input
                  value={form.intendedField}
                  onChange={(e) => update({ intendedField: e.target.value })}
                />
              </Field>

              <div className="space-y-2">
                <p className="text-sm font-medium text-zinc-700">Target Countries</p>
                <div className="flex flex-wrap gap-2">
                  {TARGET_COUNTRIES.map((country) => {
                    const selected = form.targetCountries.includes(country);
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() =>
                          update({
                            targetCountries: selected
                              ? form.targetCountries.filter((c) => c !== country)
                              : [...form.targetCountries, country],
                          })
                        }
                        className={cn(
                          "border px-3 py-1 text-sm",
                          selected
                            ? "border-indigo-300 bg-indigo-100 text-indigo-700"
                            : "border-zinc-200 text-zinc-600 hover:bg-zinc-50",
                        )}
                      >
                        {country}
                      </button>
                    );
                  })}
                </div>
              </div>

              <Field label="Scholarship Start Year">
                <Select value={form.startYear} onChange={(e) => update({ startYear: e.target.value })}>
                  <option value="">Select year</option>
                  {START_YEARS.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-zinc-700">Motivation</p>
                  <p className="text-xs text-zinc-500">
                    {motivationLen}/{MOTIVATION_MAX}
                  </p>
                </div>
                <Textarea
                  rows={4}
                  value={form.motivation}
                  onChange={(e) => update({ motivation: e.target.value.slice(0, MOTIVATION_MAX) })}
                  placeholder="Why do you want to study abroad?"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-zinc-700">5-year goal</p>
                  <p className="text-xs text-zinc-500">
                    {goalLen}/{GOAL_MAX}
                  </p>
                </div>
                <Input
                  value={form.bigGoal}
                  onChange={(e) => update({ bigGoal: e.target.value.slice(0, GOAL_MAX) })}
                  placeholder="In 5 years I want to..."
                />
              </div>
            </section>
          )}

          {activeSection === "billing" && (
            <section
              ref={(el) => {
                sectionRefs.current.billing = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-zinc-200 pb-3">
                <h1 className="text-xl font-semibold text-zinc-900">Current Plan</h1>
              </header>

              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3 border border-zinc-200 bg-white p-4">
                  <div>
                    <p className="text-sm font-semibold text-zinc-900">Free</p>
                    <p className="text-xl font-semibold text-zinc-900">$0 / month</p>
                  </div>
                  <ul className="space-y-1 text-sm text-zinc-600">
                    <li>· 3 scholarship searches per month</li>
                    <li>· 1 AI Prep Plan per month</li>
                    <li>· 1 Essay Review per month</li>
                    <li>· Browse all opportunities manually</li>
                    <li>· Basic readiness score</li>
                  </ul>
                  <button
                    type="button"
                    disabled
                    className="h-9 w-full cursor-not-allowed bg-zinc-200 text-sm font-medium text-zinc-600"
                  >
                    Current Plan
                  </button>
                </div>

                <div className="space-y-3 border-2 border-indigo-500 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-zinc-900">Pro</p>
                    <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                      POPULAR
                    </span>
                  </div>
                  <p className="text-xl font-semibold text-zinc-900">$9 / month</p>
                  <ul className="space-y-1 text-sm text-zinc-600">
                    <li>· Unlimited scholarship searches</li>
                    <li>· Unlimited AI Prep Plans</li>
                    <li>· Unlimited Essay Reviews</li>
                    <li>· ✦ AI Auto-Match across all categories</li>
                    <li>· ✦ Weekly smart reminders via email + Telegram</li>
                    <li>· ✦ Priority support</li>
                  </ul>
                  <button
                    type="button"
                    onClick={onUpgradeClick}
                    className="h-9 w-full bg-indigo-500 text-sm font-medium text-white hover:bg-indigo-600"
                  >
                    Upgrade to Pro →
                  </button>
                </div>
              </div>

              <p className="text-sm text-zinc-600">
                🎉 Beta period: All Pro features are free right now. Enjoy unlimited access while we prepare our launch.
              </p>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <p className="text-sm font-medium text-zinc-700">{label}</p>
      {children}
    </div>
  );
}

function MiniScore({ value }: { value: number }) {
  const dash = 2 * Math.PI * 16;
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10">
      <circle cx="20" cy="20" r="16" fill="none" stroke="#E4E4E7" strokeWidth="4" />
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        stroke="#6366F1"
        strokeWidth="4"
        strokeDasharray={dash}
        strokeDashoffset={dash - (dash * value) / 100}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}
