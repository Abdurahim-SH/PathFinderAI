"use client";

import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Input, Select, Textarea } from "@/components/ui";
import { useApp } from "@/context/app-context";
import type { Profile } from "@/lib/types";
import { cn } from "@/lib/utils";

export const dynamic = 'force-dynamic';

type SectionId = "personal" | "academic" | "tests" | "goals" | "billing";
type ScoredSectionId = Exclude<SectionId, "billing">;

const MENU_ITEMS: { id: ScoredSectionId; label: string }[] = [
  { id: "personal", label: "Personal Info" },
  { id: "academic", label: "Academic Background" },
  { id: "tests", label: "Test Scores" },
  { id: "goals", label: "Goals & Preferences" },
];
const BILLING_MENU_ITEM: { id: SectionId; label: string } = { id: "billing", label: "Billing" };

const EDUCATION_LEVELS = [
  "High School",
  "Bachelor in progress",
  "Bachelor completed",
  "Master in progress",
  "Master completed",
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

const GRADUATION_YEARS = Array.from({ length: 9 }, (_, i) => String(2020 + i));
const TEST_TYPES = ["IELTS", "TOEFL", "Duolingo", "SAT", "GRE", "GMAT", "German", "French", "Other"];
const DEGREE_OPTIONS = ["Bachelor", "Master", "MBA", "PhD", "Short Course", "Fellowship"];
const TARGET_COUNTRIES = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan", "Any"];
const TARGET_COUNTRIES_OPTIONS = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan", "Any"];
const START_YEARS = ["2025", "2026", "2027", "2028"];
const COUNTRY_OPTIONS = [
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

const MOTIVATION_MAX = 300;
const GOAL_MAX = 140;

export default function ProfilePage() {
  const { profile, syncProfile } = useApp();
  const [activeSection, setActiveSection] = useState<SectionId>("personal");
  
  // Исправление 1: Инициализируем форму либо из профиля, либо пустым объектом, чтобы не было undefined
  const [form, setForm] = useState<Profile | null>(profile || null);
  const [showSaved, setShowSaved] = useState(false);
  const [showBillingToast, setShowBillingToast] = useState(false);

  // Исправление 2: Синхронизируем форму, если профиль подгрузился позже
  useEffect(() => {
    if (profile && !form) {
      setForm(profile);
    }
  }, [profile, form]);

  useEffect(() => {
    const raw = window.localStorage.getItem("pathfinder.profile");
    if (!raw) return;
    try {
      setForm(JSON.parse(raw) as Profile);
    } catch {
      // keep form from context
    }
  }, []);

  const [showAddScore, setShowAddScore] = useState(false);
  const [draftTestType, setDraftTestType] = useState("IELTS");
  const [draftScore, setDraftScore] = useState("");

  const sectionRefs = useRef<Record<SectionId, HTMLElement | null>>({
    personal: null,
    academic: null,
    tests: null,
    goals: null,
    billing: null,
  });
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef("");

  const update = (patch: Partial<Profile>) => {
    if (!form) return;
    setForm((prev) => prev ? ({ ...prev, ...patch }) : prev);
  };

  useEffect(() => {
    if (!form) return;
    const serialized = JSON.stringify(form);
    if (serialized === lastSavedRef.current) return;
    const t = window.setTimeout(() => {
      syncProfile(form);
      lastSavedRef.current = JSON.stringify(form);
      setShowSaved(true);
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => setShowSaved(false), 2000);
    }, 400);
    return () => clearTimeout(t);
  }, [form, syncProfile]);

  const scores = useMemo(() => {
    // Исправление 3: Добавлены проверки ?. чтобы не падало без данных
    const namePoints = form?.fullName?.trim() ? 10 : 0;
    const academicCorePoints =
      form?.educationLevel?.trim() &&
      form?.institution?.trim() &&
      form?.fieldOfStudy?.trim() &&
      form?.graduationYear?.trim()
        ? 20
        : 0;
    const gpaPoints = form?.gpa?.trim() ? 10 : 0;
    const testPoints = (form?.testScores?.length || 0) > 0 ? 30 : 0;
    const goalsPoints =
      form?.intendedDegree?.trim() &&
      form?.intendedField?.trim() &&
      form?.startYear?.trim() &&
      form?.motivation?.trim() &&
      form?.bigGoal?.trim() &&
      (form?.targetCountries?.length || 0) > 0
        ? 30
        : 0;

    const total = namePoints + academicCorePoints + gpaPoints + testPoints + goalsPoints;
    const sectionPoints: Record<ScoredSectionId, { value: number; max: number }> = {
      personal: { value: namePoints, max: 10 },
      academic: { value: academicCorePoints + gpaPoints, max: 30 },
      tests: { value: testPoints, max: 30 },
      goals: { value: goalsPoints, max: 30 },
    };

    return { total, sectionPoints };
  }, [form]);

  const weakestSection = useMemo(() => {
    const ordered = (Object.entries(scores.sectionPoints) as [
      ScoredSectionId,
      { value: number; max: number },
    ][]).sort(
      (a, b) => a[1].value / a[1].max - b[1].value / b[1].max,
    );
    return ordered[0][0];
  }, [scores.sectionPoints]);

  const jumpToSection = (section: SectionId) => {
    setActiveSection(section);
    requestAnimationFrame(() => {
      sectionRefs.current[section]?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const addScore = () => {
    if (!draftScore.trim() || !form) return;
    update({
      testScores: [...form.testScores, { test: draftTestType, score: draftScore.trim() }],
    });
    setDraftScore("");
    setShowAddScore(false);
  };

  const removeScore = (idx: number) => {
    if (!form) return;
    update({ testScores: form.testScores.filter((_, i) => i !== idx) });
  };

  // Исправление 4: Защита от рендеринга пустой формы
  if (!form) {
    return (
      <div className="pf-page-content flex items-center justify-center min-h-[400px]">
        <div className="animate-pulse text-[var(--text-secondary)]">Loading profile...</div>
      </div>
    );
  }

  const motivationLen = form.motivation?.length || 0;
  const goalLen = form.bigGoal?.length || 0;

  return (
    <div className="pf-page-content">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-2 py-4 sm:px-3 md:flex-row md:gap-6 md:px-6 md:py-6">
        <aside className="w-full shrink-0 space-y-3 md:w-[200px] md:space-y-4">
          <nav className="hidden flex-col md:flex">
            {MENU_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => jumpToSection(item.id)}
                className={cn(
                  "border-l-[3px] px-3 py-2 text-left text-sm transition-all duration-150",
                  activeSection === item.id
                    ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--text-primary)]"
                    : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]",
                )}
              >
                {item.label}
              </button>
            ))}
            <div className="my-2 border-t border-[var(--border)]" />
            <button
              type="button"
              onClick={() => jumpToSection(BILLING_MENU_ITEM.id)}
              className={cn(
                "border-l-[3px] px-3 py-2 text-left text-sm transition-all duration-150",
                activeSection === BILLING_MENU_ITEM.id
                  ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--text-primary)]"
                  : "border-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]",
              )}
            >
              {BILLING_MENU_ITEM.label}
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
                    ? "border-[var(--accent)] text-[var(--accent-bright)]"
                    : "border-transparent text-[var(--text-secondary)]",
                )}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => jumpToSection(BILLING_MENU_ITEM.id)}
              className={cn(
                "whitespace-nowrap border-b-2 px-2 py-1.5 text-sm",
                activeSection === BILLING_MENU_ITEM.id
                  ? "border-[var(--accent)] text-[var(--accent-bright)]"
                  : "border-transparent text-[var(--text-secondary)]",
              )}
            >
              {BILLING_MENU_ITEM.label}
            </button>
          </div>

          <button
            type="button"
            onClick={() => jumpToSection(weakestSection)}
            className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3 text-left md:bg-transparent"
          >
            <p className="text-xs font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">Profile Score</p>
            <div className="mt-2 flex items-center gap-3">
              <MiniScore value={scores.total} />
              <p className="text-xs font-semibold text-[var(--accent-bright)]">{scores.total} / 100</p>
            </div>
          </button>
        </aside>

        <main className="relative min-h-[620px] flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 pb-5 pt-12 sm:px-4 md:px-8 md:py-5">
          <div
            className={cn(
              "absolute right-3 top-4 flex items-center gap-1.5 text-[11px] text-[var(--green)] transition-opacity sm:right-4 sm:text-xs md:right-6 md:top-5",
              showSaved ? "opacity-100" : "opacity-0",
            )}
          >
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Saved
          </div>

          {activeSection === "personal" && (
            <section
              ref={(el) => {
                sectionRefs.current.personal = el;
              }}
              className="space-y-5"
            >
              <header className="border-b border-[var(--border)] pb-3">
                <h1 className="text-xl font-semibold text-[var(--text-primary)]">Personal Info</h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Basic information about you</p>
              </header>

              <Field label="Full Name">
                <Input value={form.fullName} onChange={(e) => update({ fullName: e.target.value })} />
              </Field>

              <Field label="Date of Birth">
                <Input
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) => update({ dateOfBirth: e.target.value })}
                  className="[&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-100 [&::-webkit-calendar-picker-indicator]:invert"
                />
              </Field>

              <Field label="Nationality">
                <Select
                  value={form.nationality}
                  onChange={(e) => update({ nationality: e.target.value })}
                >
                  <option value="">Select nationality</option>
                  {COUNTRY_OPTIONS.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Country of Residence">
                <Select
                  value={form.countryOfResidence}
                  onChange={(e) => update({ countryOfResidence: e.target.value })}
                >
                  <option value="">Select country of residence</option>
                  {COUNTRY_OPTIONS.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </Select>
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
              <header className="border-b border-[var(--border)] pb-3">
                <h1 className="text-xl font-semibold text-[var(--text-primary)]">Academic Background</h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Your education history</p>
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
                <Select
                  value={form.fieldOfStudy}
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

              <Field label="GPA">
                <Input
                  type="number"
                  step="0.01"
                  inputMode="decimal"
                  value={form.gpa}
                  onChange={(e) => {
                    const raw = e.target.value;
                    if (raw === "" || /^\d*(\.\d{0,2})?$/.test(raw)) {
                      update({ gpa: raw });
                    }
                  }}
                  placeholder="e.g. 3.80"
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
              <header className="border-b border-[var(--border)] pb-3">
                <h1 className="text-xl font-semibold text-[var(--text-primary)]">Test Scores</h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Official language and academic test results</p>
              </header>

              {form.testScores.length === 0 ? (
                <div className="rounded-lg border border-[var(--yellow)]/40 bg-[rgba(251,191,36,0.12)] px-3 py-2 text-sm text-[var(--yellow)]">
                  No test scores added. Most international scholarships require a language certificate.
                  Consider taking IELTS or Duolingo.
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => setShowAddScore((prev) => !prev)}
                className="min-h-11 rounded-lg border border-[var(--accent)] px-3 py-1.5 text-sm font-medium text-[var(--accent-bright)]"
              >
                + Add Score
              </button>

              {showAddScore ? (
                <div className="grid gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-3 md:grid-cols-[1fr_1fr_auto]">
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
                    className="min-h-11 rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-bright)]"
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
                    className="rounded-full border border-[var(--accent)] bg-[var(--accent-dim)] px-3 py-1 text-sm text-[var(--accent-bright)]"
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
              <header className="border-b border-[var(--border)] pb-3">
                <h1 className="text-xl font-semibold text-[var(--text-primary)]">Goals & Preferences</h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">What you are looking for</p>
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
                <Select
                  value={form.intendedField}
                  onChange={(e) => update({ intendedField: e.target.value })}
                >
                  <option value="">Select intended field</option>
                  {STUDY_FIELD_OPTIONS.map((field) => (
                    <option key={field} value={field}>
                      {field}
                    </option>
                  ))}
                </Select>
              </Field>

              <div className="space-y-2">
                <p className="text-sm font-medium text-zinc-700">Target Countries</p>
                <div className="flex flex-wrap gap-2">
                  {TARGET_COUNTRIES_OPTIONS.map((country) => {
                    const selected = form.targetCountries?.includes(country);
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() =>
                          update({
                            targetCountries: selected
                              ? form.targetCountries.filter((c) => c !== country)
                              : [...(form.targetCountries || []), country],
                          })
                        }
                    className={cn(
                          "min-h-11 rounded-full border px-3 py-1 text-sm",
                          selected
                            ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent-bright)]"
                            : "border-[var(--border)] text-[var(--text-secondary)] hover:bg-[var(--surface-2)]",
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
                  <p className="text-sm font-medium text-[var(--text-secondary)]">Motivation</p>
                  <p className="text-xs text-[var(--text-secondary)]">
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
                  <p className="text-sm font-medium text-[var(--text-secondary)]">5-year goal</p>
                  <p className="text-xs text-[var(--text-secondary)]">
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
              <header className="border-b border-[var(--border)] pb-3">
                <h1 className="text-xl font-semibold text-[var(--text-primary)]">Current Plan</h1>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">Choose the plan that fits your application workflow.</p>
              </header>

              {showBillingToast && (
                <div className="rounded-md border border-[var(--green)]/40 bg-[rgba(52,211,153,0.12)] px-3 py-2 text-sm text-[var(--green)]">
                  Coming soon! Full access is free during our beta.
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-4">
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Free</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">$0 / month</p>
                  <ul className="mt-3 space-y-1 text-sm text-[var(--text-secondary)]">
                    <li>· 3 scholarship searches per month</li>
                    <li>· 1 AI Prep Plan per month</li>
                    <li>· 1 Essay Review per month</li>
                    <li>· Browse all opportunities manually</li>
                    <li>· Basic readiness score</li>
                  </ul>
                  <button
                    type="button"
                    disabled
                    className="mt-4 min-h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm font-medium text-[var(--text-secondary)]"
                  >
                    Current Plan
                  </button>
                </div>

                <div className="relative rounded-xl border border-[var(--accent)] bg-[var(--surface-2)] p-4">
                  <span className="absolute right-3 top-3 rounded-full bg-[var(--accent)] px-2 py-0.5 text-[10px] font-semibold text-white">
                    POPULAR
                  </span>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">Pro</p>
                  <p className="mt-1 text-2xl font-bold text-[var(--text-primary)]">$9 / month</p>
                  <ul className="mt-3 space-y-1 text-sm text-[var(--text-secondary)]">
                    <li>· Unlimited scholarship searches</li>
                    <li>· Unlimited AI Prep Plans</li>
                    <li>· Unlimited Essay Reviews</li>
                    <li>· ✦ AI Auto-Match across all categories</li>
                    <li>· ✦ Weekly smart reminders via email + Telegram</li>
                    <li>· ✦ Priority support</li>
                  </ul>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBillingToast(true);
                      window.setTimeout(() => setShowBillingToast(false), 3200);
                    }}
                    className="mt-4 min-h-11 w-full rounded-lg bg-[var(--accent)] px-3 py-2 text-sm font-medium text-white transition-all duration-150 hover:scale-[1.01] hover:bg-[var(--accent-bright)]"
                  >
                    Upgrade to Pro →
                  </button>
                </div>
              </div>

              <p className="text-sm text-[var(--text-secondary)]">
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
      <p className="text-[11px] font-medium uppercase tracking-[0.08em] text-[var(--text-dim)]">{label}</p>
      {children}
    </div>
  );
}

function MiniScore({ value }: { value: number }) {
  const dash = 2 * Math.PI * 16;
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10">
      <circle cx="20" cy="20" r="16" fill="none" stroke="var(--border)" strokeWidth="4" />
      <circle
        cx="20"
        cy="20"
        r="16"
        fill="none"
        stroke="var(--accent)"
        strokeWidth="4"
        strokeDasharray={dash}
        strokeDashoffset={dash - (dash * value) / 100}
        transform="rotate(-90 20 20)"
      />
    </svg>
  );
}