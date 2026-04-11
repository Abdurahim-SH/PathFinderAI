"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Info,
  Plus,
  X,
} from "lucide-react";
import { Button, Card, Input, Select, Textarea } from "@/components/ui";
import { useApp } from "@/context/app-context";
import type { Profile, TestScore } from "@/lib/types";
import {
  cn,
  calcReadinessScore,
  calcReadinessBreakdown,
  deriveLanguages,
} from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────

const COUNTRIES = [
  "Afghanistan","Albania","Algeria","Argentina","Armenia","Australia","Austria",
  "Azerbaijan","Bangladesh","Belarus","Belgium","Brazil","Cambodia","Canada",
  "China","Colombia","Croatia","Czech Republic","Denmark","Egypt","Estonia",
  "Ethiopia","Finland","France","Georgia","Germany","Ghana","Greece","Hungary",
  "India","Indonesia","Iran","Iraq","Italy","Japan","Jordan","Kazakhstan",
  "Kenya","Kyrgyzstan","Latvia","Lithuania","Malaysia","Mexico","Moldova",
  "Mongolia","Morocco","Netherlands","New Zealand","Nigeria","Norway","Pakistan",
  "Philippines","Poland","Portugal","Romania","Russia","Saudi Arabia","Serbia",
  "Singapore","Slovakia","Slovenia","South Korea","Spain","Sri Lanka","Sweden",
  "Switzerland","Tajikistan","Thailand","Turkey","Turkmenistan","Ukraine",
  "United Kingdom","United States","Uzbekistan","Vietnam","Other",
];

const EDUCATION_LEVELS = [
  "High School",
  "Bachelor in progress",
  "Bachelor completed",
  "Master in progress",
  "Master completed",
];

const GRADUATION_YEARS = Array.from({ length: 7 }, (_, i) => String(2022 + i));

type TestMeta =
  | { id: string; label: string; kind: "number"; min: string; max: string; step?: string; placeholder: string }
  | { id: string; label: string; kind: "select"; options: string[] }
  | { id: string; label: string; kind: "text"; placeholder: string };

const TEST_TYPES: TestMeta[] = [
  { id: "IELTS", label: "IELTS", kind: "number", min: "0", max: "9", step: "0.5", placeholder: "e.g. 7.0" },
  { id: "TOEFL", label: "TOEFL", kind: "number", min: "0", max: "120", placeholder: "e.g. 100" },
  { id: "Duolingo", label: "Duolingo English Test", kind: "number", min: "10", max: "160", placeholder: "e.g. 120" },
  { id: "SAT", label: "SAT", kind: "number", min: "400", max: "1600", placeholder: "e.g. 1400" },
  { id: "GRE", label: "GRE", kind: "number", min: "260", max: "340", placeholder: "e.g. 320" },
  { id: "GMAT", label: "GMAT", kind: "number", min: "200", max: "800", placeholder: "e.g. 650" },
  { id: "German", label: "German Level", kind: "select", options: ["A1","A2","B1","B2","C1","C2"] },
  { id: "French DELF", label: "French DELF", kind: "select", options: ["A1","A2","B1","B2","C1","C2"] },
  { id: "Other", label: "Other", kind: "text", placeholder: "e.g. HSK 5 or Goethe B2" },
];

const DEGREE_OPTIONS = ["Bachelor", "Master", "MBA", "PhD", "Short course"];
const TARGET_COUNTRIES = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Any"];
const START_YEARS = ["2025", "2026", "2027"];
const STEP_LABELS = ["Who are you?", "Your academics", "Test scores", "Your goals"];

const MOTIVATION_MIN = 50;
const MOTIVATION_MAX = 300;
const GOAL_MAX = 140;

// ─── Main component ───────────────────────────────────────────────────────────

export default function ProfilePage() {
  const { profile, saveProfile } = useApp();
  const router = useRouter();

  const [step, setStep] = useState(1);
  const [form, setForm] = useState<Profile>(profile);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [testDraftId, setTestDraftId] = useState("IELTS");
  const [testDraftScore, setTestDraftScore] = useState("");
  const [showTestAdder, setShowTestAdder] = useState(false);
  const [showSaved, setShowSaved] = useState(false);

  const fileRef = useRef<HTMLInputElement>(null);
  const fullNameRef = useRef<HTMLInputElement>(null);
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Auto-focus Full Name when on step 1
  useEffect(() => {
    if (step === 1) {
      const t = setTimeout(() => fullNameRef.current?.focus(), 80);
      return () => clearTimeout(t);
    }
  }, [step]);

  const update = (patch: Partial<Profile>) =>
    setForm((prev) => ({ ...prev, ...patch }));

  // Auto-save to localStorage + show "Saved" indicator (async to satisfy linter)
  useEffect(() => {
    window.localStorage.setItem("pathfinder.profile", JSON.stringify(form));
    if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    // Defer setState to avoid synchronous-setState-in-effect lint error
    const showTimer = setTimeout(() => setShowSaved(true), 0);
    savedTimerRef.current = setTimeout(() => setShowSaved(false), 2000);
    return () => {
      clearTimeout(showTimer);
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current);
    };
  }, [form]);

  const goNext = () => {
    if (step < 4) {
      setStep((s) => s + 1);
      return;
    }
    const derived = deriveLanguages(form.testScores || [], form.nationality || "");
    const age = form.dateOfBirth
      ? Math.floor(
          (Date.now() - new Date(form.dateOfBirth).getTime()) /
            (365.25 * 24 * 60 * 60 * 1000),
        )
      : form.age || 0;
    const finalProfile: Profile = {
      ...form,
      languages: derived,
      experience: form.motivation || form.experience || "",
      goals: form.bigGoal || form.goals || "",
      age,
      country: form.nationality || form.country || "",
      degreeLevel: form.intendedDegree || form.degreeLevel || "",
    };
    saveProfile(finalProfile);
    setForm(finalProfile);
    setStep(5);
  };

  const goBack = () => setStep((s) => Math.max(1, s - 1));

  const addTest = () => {
    if (!testDraftScore.trim()) return;
    const meta = TEST_TYPES.find((t) => t.id === testDraftId);
    const label = meta?.label ?? testDraftId;
    update({ testScores: [...(form.testScores || []), { test: label, score: testDraftScore }] });
    setTestDraftScore("");
    setShowTestAdder(false);
  };

  const removeTest = (i: number) =>
    update({ testScores: form.testScores.filter((_, idx) => idx !== i) });

  const handlePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoPreview(URL.createObjectURL(file));
  };

  if (step === 5) {
    return (
      <ResultScreen
        form={form}
        onDiscover={() => router.push("/discover")}
        onEdit={() => setStep(4)}
      />
    );
  }

  const currentTestMeta = TEST_TYPES.find((t) => t.id === testDraftId) ?? TEST_TYPES[0];
  const motivationLen = (form.motivation || "").length;
  const goalLen = (form.bigGoal || "").length;
  const progressPct = (step / 4) * 100;

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">

      {/* ── Progress header ── */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-semibold text-zinc-900">
              {STEP_LABELS[step - 1]}
            </h1>
            <p className="mt-0.5 text-sm text-zinc-500">Step {step} of 4</p>
          </div>
          <div className="flex items-center gap-3">
            {/* Auto-saved indicator */}
            <span
              className={cn(
                "flex items-center gap-1.5 text-xs font-medium text-emerald-600 transition-opacity duration-500",
                showSaved ? "opacity-100" : "opacity-0",
              )}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              Saved
            </span>
            <span className="text-lg font-bold text-indigo-600">
              {Math.round(progressPct)}%
            </span>
          </div>
        </div>

        {/* Smooth continuous progress bar */}
        <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-500 ease-out"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* Step labels */}
        <div className="flex text-[11px]">
          {STEP_LABELS.map((label, i) => (
            <span
              key={label}
              className={cn(
                "flex-1 text-center",
                i + 1 < step
                  ? "font-medium text-indigo-500"
                  : i + 1 === step
                    ? "font-semibold text-indigo-700"
                    : "text-zinc-400",
              )}
            >
              {i + 1 < step ? "✓ " : ""}{label}
            </span>
          ))}
        </div>
      </div>

      {/* ── Step card ── */}
      <Card className="space-y-5">

        {/* STEP 1 ─ Identity */}
        {step === 1 && (
          <div className="space-y-5">
            <p className="text-sm text-zinc-500">
              Tell us who you are so PathFinder can personalize your experience.
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Full Name <span className="text-red-400">*</span>
                </label>
                <Input
                  ref={fullNameRef}
                  value={form.fullName}
                  onChange={(e) => update({ fullName: e.target.value })}
                  placeholder="Your full name"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Date of Birth
                </label>
                <Input
                  type="date"
                  value={form.dateOfBirth || ""}
                  onChange={(e) => update({ dateOfBirth: e.target.value })}
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Nationality
                </label>
                <SearchableSelect
                  value={form.nationality || ""}
                  onChange={(v) => update({ nationality: v })}
                  options={COUNTRIES}
                  placeholder="Search countries…"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Country of Residence
                </label>
                <SearchableSelect
                  value={form.countryOfResidence || ""}
                  onChange={(v) => update({ countryOfResidence: v })}
                  options={COUNTRIES}
                  placeholder="Search countries…"
                />
              </div>
            </div>

            {/* Photo upload — optional, last */}
            <div className="border-t border-zinc-100 pt-4">
              <p className="mb-3 text-xs font-medium text-zinc-500 uppercase tracking-wide">
                Profile photo <span className="normal-case font-normal text-zinc-400">(optional)</span>
              </p>
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-dashed border-zinc-300 bg-zinc-50 transition hover:border-indigo-400"
                >
                  {photoPreview ? (
                    <img src={photoPreview} alt="Avatar preview" className="h-full w-full object-cover" />
                  ) : (
                    <div className="flex h-full flex-col items-center justify-center gap-0.5 text-zinc-400">
                      <Camera className="h-5 w-5" />
                      <span className="text-[10px]">Upload</span>
                    </div>
                  )}
                </button>
                <div>
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    className="text-sm font-medium text-indigo-600 hover:underline"
                  >
                    {photoPreview ? "Change photo" : "Add a profile photo"}
                  </button>
                  <p className="mt-0.5 text-xs text-zinc-400">JPG or PNG, shown on your profile</p>
                </div>
                <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handlePhoto} />
              </div>
            </div>
          </div>
        )}

        {/* STEP 2 ─ Academics */}
        {step === 2 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              Your academic background helps us match you with the right scholarships.
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Highest education level completed
                </label>
                <Select
                  value={form.educationLevel || ""}
                  onChange={(e) => update({ educationLevel: e.target.value })}
                >
                  <option value="">Select level…</option>
                  {EDUCATION_LEVELS.map((l) => <option key={l}>{l}</option>)}
                </Select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Institution name
                </label>
                <Input
                  value={form.institution || ""}
                  onChange={(e) => update({ institution: e.target.value })}
                  placeholder="e.g. Westminster International University in Tashkent"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center gap-1.5">
                  <label className="text-sm font-medium text-zinc-700">GPA</label>
                  <Tooltip
                    content={
                      <p>
                        Most scholarships require a minimum GPA. We use this to filter which
                        scholarships you&apos;re eligible for and rank your matches.
                      </p>
                    }
                  >
                    <span className="inline-flex cursor-help items-center gap-1 rounded-full text-xs text-indigo-500 hover:text-indigo-700">
                      <HelpCircle className="h-3.5 w-3.5" />
                      Why does this matter?
                    </span>
                  </Tooltip>
                </div>
                <Input
                  value={form.gpa || ""}
                  onChange={(e) => update({ gpa: e.target.value })}
                  placeholder="e.g. 87/100"
                />
                <p className="mt-1 text-xs text-zinc-400">
                  Enter in any format: 87/100, 3.8/4.0, or 4.5/5.0
                </p>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Graduation year
                </label>
                <Select
                  value={form.graduationYear || ""}
                  onChange={(e) => update({ graduationYear: e.target.value })}
                >
                  <option value="">Select year…</option>
                  {GRADUATION_YEARS.map((y) => <option key={y}>{y}</option>)}
                </Select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Field of study
                </label>
                <Input
                  value={form.fieldOfStudy || ""}
                  onChange={(e) => update({ fieldOfStudy: e.target.value })}
                  placeholder="e.g. Business Administration, Computer Science…"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 3 ─ Test scores */}
        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              Add any official test results you have. These help match you with scholarship language requirements.
            </p>

            {/* No-tests warning */}
            {(form.testScores || []).length === 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4">
                <div className="flex gap-3">
                  <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                  <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-amber-800">
                      No language test added yet
                    </p>
                    <p className="text-sm text-amber-700">
                      Without a language test score, you may not qualify for most international
                      scholarships. <strong>IELTS</strong> or <strong>Duolingo English Test</strong> are
                      the fastest options to get started.
                    </p>
                    <Tooltip
                      content={
                        <div className="space-y-2 text-xs">
                          <p className="font-semibold text-zinc-800">Which test should I take?</p>
                          <div className="space-y-1.5">
                            <div>
                              <p className="font-medium text-indigo-700">IELTS — Most accepted</p>
                              <p className="text-zinc-600">Accepted by 95% of universities. Band 6.5–7.0 needed for most scholarships. Takes ~2–3 months to prepare.</p>
                            </div>
                            <div>
                              <p className="font-medium text-indigo-700">Duolingo — Fastest & cheapest</p>
                              <p className="text-zinc-600">$65 online, results in 48 hours. Accepted by 5,000+ universities. Score 110–120 = B2 level. Great for quick applications.</p>
                            </div>
                            <div>
                              <p className="font-medium text-indigo-700">TOEFL — US-focused</p>
                              <p className="text-zinc-600">Required by many US universities. Score 90+ for Fulbright. Less common for European scholarships.</p>
                            </div>
                          </div>
                        </div>
                      }
                      width="w-80"
                    >
                      <button
                        type="button"
                        className="inline-flex items-center gap-1 text-sm font-medium text-amber-700 hover:text-amber-900 hover:underline"
                      >
                        Which test should I take? →
                      </button>
                    </Tooltip>
                  </div>
                </div>
              </div>
            )}

            {/* Added scores */}
            {(form.testScores || []).length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.testScores.map((ts: TestScore, i: number) => (
                  <span
                    key={i}
                    className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700"
                  >
                    {ts.test} {ts.score}
                    <button
                      type="button"
                      onClick={() => removeTest(i)}
                      className="text-indigo-400 hover:text-indigo-700"
                      aria-label={`Remove ${ts.test}`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}

            {/* Add test form or prominent CTA */}
            {showTestAdder ? (
              <div className="rounded-lg border border-zinc-200 bg-zinc-50 p-4 space-y-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-600">Test</label>
                    <Select
                      value={testDraftId}
                      onChange={(e) => { setTestDraftId(e.target.value); setTestDraftScore(""); }}
                    >
                      {TEST_TYPES.map((t) => (
                        <option key={t.id} value={t.id}>{t.label}</option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-zinc-600">Score</label>
                    {currentTestMeta.kind === "select" ? (
                      <Select
                        value={testDraftScore}
                        onChange={(e) => setTestDraftScore(e.target.value)}
                      >
                        <option value="">Select level…</option>
                        {currentTestMeta.options.map((o) => <option key={o}>{o}</option>)}
                      </Select>
                    ) : (
                      <Input
                        type={currentTestMeta.kind === "text" ? "text" : "number"}
                        value={testDraftScore}
                        onChange={(e) => setTestDraftScore(e.target.value)}
                        placeholder={currentTestMeta.placeholder}
                        min={currentTestMeta.kind === "number" ? currentTestMeta.min : undefined}
                        max={currentTestMeta.kind === "number" ? currentTestMeta.max : undefined}
                        step={currentTestMeta.kind === "number" ? currentTestMeta.step : undefined}
                      />
                    )}
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button onClick={addTest}>Add</Button>
                  <Button variant="ghost" onClick={() => { setShowTestAdder(false); setTestDraftScore(""); }}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              /* Prominent CTA — especially visible when no scores yet */
              <button
                type="button"
                onClick={() => setShowTestAdder(true)}
                className={cn(
                  "group w-full rounded-lg border-2 border-dashed p-4 text-center transition",
                  (form.testScores || []).length === 0
                    ? "border-indigo-300 bg-indigo-50 hover:border-indigo-500 hover:bg-indigo-100"
                    : "border-zinc-200 hover:border-indigo-300 hover:bg-zinc-50",
                )}
              >
                <span className="inline-flex items-center gap-2 font-semibold text-indigo-600 group-hover:text-indigo-700">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-indigo-100 group-hover:bg-indigo-200">
                    <Plus className="h-4 w-4" />
                  </span>
                  Add Test Score
                </span>
                {(form.testScores || []).length === 0 && (
                  <p className="mt-1 text-xs text-indigo-500">
                    IELTS, TOEFL, Duolingo, GRE, SAT and more
                  </p>
                )}
              </button>
            )}
          </div>
        )}

        {/* STEP 4 ─ Goals */}
        {step === 4 && (
          <div className="space-y-4">
            <p className="text-sm text-zinc-500">
              Tell PathFinder your goals — we&apos;ll match you with the right opportunities.
            </p>

            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Intended degree
                </label>
                <Select
                  value={form.intendedDegree || ""}
                  onChange={(e) => update({ intendedDegree: e.target.value })}
                >
                  <option value="">Select degree…</option>
                  {DEGREE_OPTIONS.map((d) => <option key={d}>{d}</option>)}
                </Select>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Scholarship start year
                </label>
                <Select
                  value={form.startYear || ""}
                  onChange={(e) => update({ startYear: e.target.value })}
                >
                  <option value="">Select year…</option>
                  {START_YEARS.map((y) => <option key={y}>{y}</option>)}
                </Select>
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Intended field of study
                </label>
                <Input
                  value={form.intendedField || ""}
                  onChange={(e) => update({ intendedField: e.target.value })}
                  placeholder="What do you want to study?"
                />
              </div>

              <div className="md:col-span-2">
                <label className="mb-1.5 block text-sm font-medium text-zinc-700">
                  Target countries
                </label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {TARGET_COUNTRIES.map((country) => {
                    const selected = (form.targetCountries || []).includes(country);
                    return (
                      <button
                        key={country}
                        type="button"
                        onClick={() => {
                          const current = form.targetCountries || [];
                          update({
                            targetCountries: selected
                              ? current.filter((c) => c !== country)
                              : [...current, country],
                          });
                        }}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm font-medium transition",
                          selected
                            ? "border-indigo-300 bg-indigo-100 text-indigo-700"
                            : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50",
                        )}
                      >
                        {selected && <Check className="h-3 w-3" />}
                        {country}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Motivation — with char counter + min/max */}
              <div className="md:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-zinc-700">
                    Why do you want this scholarship?
                  </label>
                  <div className="flex items-center gap-1.5">
                    {motivationLen >= MOTIVATION_MIN && (
                      <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-100">
                        <Check className="h-2.5 w-2.5 text-emerald-600" />
                      </span>
                    )}
                    <span
                      className={cn(
                        "text-xs tabular-nums",
                        motivationLen > MOTIVATION_MAX
                          ? "font-semibold text-red-500"
                          : motivationLen >= MOTIVATION_MIN
                            ? "text-emerald-600"
                            : "text-zinc-400",
                      )}
                    >
                      {motivationLen}/{MOTIVATION_MAX}
                    </span>
                  </div>
                </div>
                <Textarea
                  rows={4}
                  value={form.motivation || ""}
                  onChange={(e) => {
                    if (e.target.value.length <= MOTIVATION_MAX)
                      update({ motivation: e.target.value });
                  }}
                  placeholder="e.g. I want to study sustainable business in Europe and return to build green startups in Uzbekistan"
                  className={cn(
                    motivationLen > 0 && motivationLen < MOTIVATION_MIN
                      ? "border-amber-300 focus:ring-amber-400"
                      : motivationLen >= MOTIVATION_MIN
                        ? "border-emerald-300 focus:ring-emerald-400"
                        : "",
                  )}
                />
                {motivationLen > 0 && motivationLen < MOTIVATION_MIN && (
                  <p className="mt-1 text-xs text-amber-600">
                    Add {MOTIVATION_MIN - motivationLen} more characters for a stronger answer
                  </p>
                )}
                {motivationLen === 0 && (
                  <p className="mt-1 text-xs text-zinc-400">
                    Write at least {MOTIVATION_MIN} characters — 2–3 sentences is ideal
                  </p>
                )}
              </div>

              {/* One big goal — 140 char limit */}
              <div className="md:col-span-2">
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-sm font-medium text-zinc-700">
                    One big goal
                  </label>
                  <span
                    className={cn(
                      "text-xs tabular-nums",
                      goalLen > GOAL_MAX * 0.9 ? "text-amber-500" : "text-zinc-400",
                    )}
                  >
                    {goalLen}/{GOAL_MAX}
                  </span>
                </div>
                <Input
                  value={form.bigGoal || ""}
                  onChange={(e) => {
                    if (e.target.value.length <= GOAL_MAX)
                      update({ bigGoal: e.target.value });
                  }}
                  placeholder="In 5 years I want to…"
                  maxLength={GOAL_MAX}
                />
                <p className="mt-1 text-xs text-zinc-400">
                  Keep it to one clear sentence — this is your north star.
                </p>
              </div>
            </div>
          </div>
        )}
      </Card>

      {/* ── Navigation ── */}
      <div className="flex items-center justify-between">
        {step > 1 ? (
          <Button variant="outline" onClick={goBack} className="gap-2">
            <ChevronLeft className="h-4 w-4" />
            Back
          </Button>
        ) : (
          <div />
        )}
        <Button onClick={goNext} className="gap-2 px-6">
          {step === 4 ? "See My Score" : "Next"}
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── Result screen ────────────────────────────────────────────────────────────

function ResultScreen({
  form,
  onDiscover,
  onEdit,
}: {
  form: Profile;
  onDiscover: () => void;
  onEdit: () => void;
}) {
  const { score, tips } = calcReadinessScore(form);
  const breakdown = calcReadinessBreakdown(form);

  const scoreColor =
    score >= 80
      ? "text-emerald-700 bg-emerald-100"
      : score >= 60
        ? "text-indigo-700 bg-indigo-100"
        : "text-amber-700 bg-amber-100";

  const scoreLabel =
    score >= 80 ? "Strong Profile" : score >= 60 ? "Good Profile" : "Needs Development";

  return (
    <div className="mx-auto max-w-2xl space-y-6 pb-10">
      <div className="space-y-1 text-center">
        <h1 className="text-3xl font-bold text-zinc-900">Your Readiness Score</h1>
        <p className="text-zinc-500">Based on the profile you just completed</p>
      </div>

      <Card className="flex flex-col items-center gap-4 py-8">
        <div className="relative h-44 w-44">
          <svg viewBox="0 0 120 120" className="h-44 w-44 -rotate-90">
            <circle cx="60" cy="60" r="50" stroke="#E4E4E7" strokeWidth="10" fill="none" />
            <circle
              cx="60" cy="60" r="50"
              stroke="url(#scoreGrad)"
              strokeWidth="10"
              fill="none"
              strokeDasharray={314}
              strokeDashoffset={314 - (314 * score) / 100}
              strokeLinecap="round"
            />
            <defs>
              <linearGradient id="scoreGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#6366F1" />
                <stop offset="100%" stopColor="#8B5CF6" />
              </linearGradient>
            </defs>
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-5xl font-bold text-zinc-900">{score}</span>
            <span className="text-sm text-zinc-500">/ 100</span>
          </div>
        </div>

        <span className={cn("rounded-full px-5 py-1.5 text-sm font-semibold", scoreColor)}>
          {scoreLabel}
        </span>

        <p className="max-w-xs text-center text-sm text-zinc-500">
          {score >= 80
            ? "You're well-prepared. Go find your ideal scholarship."
            : score >= 60
              ? "Solid foundation. A few quick wins will push you higher."
              : "Let's build up your profile to unlock more scholarships."}
        </p>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-semibold text-zinc-900">Score Breakdown</h2>
        {breakdown.map(({ label, value, max }) => (
          <div key={label}>
            <div className="mb-1.5 flex items-center justify-between text-sm">
              <span className="text-zinc-700">{label}</span>
              <span className={cn("font-semibold tabular-nums", value === max ? "text-indigo-600" : "text-zinc-400")}>
                {value}/{max}
              </span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-zinc-200">
              <div
                className={cn("h-2 rounded-full transition-all duration-700", value === max ? "bg-indigo-500" : "bg-zinc-300")}
                style={{ width: `${(value / max) * 100}%` }}
              />
            </div>
          </div>
        ))}
      </Card>

      {tips.length > 0 && (
        <Card className="space-y-2">
          <h2 className="font-semibold text-zinc-900">Quick wins to boost your score</h2>
          {tips.map((tip, i) => (
            <div key={i} className="flex gap-2.5 rounded-md bg-amber-50 p-2.5 text-sm text-zinc-700">
              <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-200 text-[10px] font-bold text-amber-700">
                !
              </span>
              {tip}
            </div>
          ))}
        </Card>
      )}

      <div className="flex gap-3">
        <Button variant="outline" onClick={onEdit} className="gap-1.5">
          <ChevronLeft className="h-4 w-4" />
          Edit Profile
        </Button>
        <Button onClick={onDiscover} className="flex-1 gap-1.5">
          Go to Discover
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}

// ─── Tooltip ──────────────────────────────────────────────────────────────────

function Tooltip({
  content,
  children,
  width = "w-64",
}: {
  content: React.ReactNode;
  children: React.ReactNode;
  width?: string;
}) {
  const [open, setOpen] = useState(false);

  return (
    <span className="relative inline-block">
      <span
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {children}
      </span>
      {open && (
        <div
          className={cn(
            "absolute bottom-full left-1/2 z-50 mb-2 -translate-x-1/2 rounded-lg border border-zinc-200 bg-white p-3 text-left shadow-lg",
            width,
          )}
        >
          {content}
          {/* Caret */}
          <div className="absolute left-1/2 top-full -translate-x-1/2 border-4 border-transparent border-t-zinc-200" />
          <div className="absolute left-1/2 top-full -mt-px -translate-x-1/2 border-4 border-transparent border-t-white" />
        </div>
      )}
    </span>
  );
}

// ─── SearchableSelect ─────────────────────────────────────────────────────────

function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = "Select…",
}: {
  value: string;
  onChange: (v: string) => void;
  options: string[];
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = query
    ? options.filter((o) => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  const handleOpen = () => {
    setOpen(true);
    setTimeout(() => inputRef.current?.focus(), 0);
  };

  return (
    <div className="relative">
      <button
        type="button"
        onClick={handleOpen}
        className="flex h-10 w-full cursor-pointer items-center rounded-md border border-zinc-300 bg-white px-3 text-left text-sm transition focus:outline-none focus:ring-2 focus:ring-indigo-500"
      >
        {value
          ? <span className="text-zinc-800">{value}</span>
          : <span className="text-zinc-400">{placeholder}</span>
        }
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => { setOpen(false); setQuery(""); }} />
          <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-md border border-zinc-200 bg-white shadow-lg">
            <div className="border-b border-zinc-100 p-2">
              <input
                ref={inputRef}
                className="w-full text-sm outline-none placeholder:text-zinc-400"
                placeholder="Type to search…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <div className="max-h-52 overflow-y-auto">
              {filtered.length === 0 ? (
                <div className="px-3 py-4 text-center text-sm text-zinc-400">No results</div>
              ) : (
                filtered.map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => { onChange(option); setOpen(false); setQuery(""); }}
                    className={cn(
                      "w-full px-3 py-2 text-left text-sm hover:bg-zinc-50",
                      option === value ? "bg-indigo-50 font-medium text-indigo-700" : "text-zinc-700",
                    )}
                  >
                    {option}
                  </button>
                ))
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
