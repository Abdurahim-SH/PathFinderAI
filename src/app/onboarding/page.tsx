"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input } from "@/components/ui";

const PROFILE_KEY = "pathfinder.profile";
const DRAFT_KEY = "pathfinder.onboardingDraft";

const EMPTY_PROFILE = {
  fullName: "",
  fieldOfStudy: "",
  dateOfBirth: "",
  nationality: "",
  countryOfResidence: "",
  educationLevel: "",
  institution: "",
  gpa: "",
  graduationYear: "",
  testScores: [],
  intendedDegree: "",
  intendedField: "",
  targetCountries: [],
  startYear: "",
  motivation: "",
  bigGoal: "",
};

export default function OnboardingPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [fieldOfStudy, setFieldOfStudy] = useState("");
  const [error, setError] = useState("");

  const skipOnboarding = () => {
    window.localStorage.setItem(PROFILE_KEY, JSON.stringify(EMPTY_PROFILE));
    window.localStorage.removeItem(DRAFT_KEY);
    router.replace("/discover");
  };

  const saveAndContinue = () => {
    if (!fullName.trim()) {
      setError("Full Name is required.");
      return;
    }
    setError("");
    window.localStorage.setItem(
      PROFILE_KEY,
      JSON.stringify({
        ...EMPTY_PROFILE,
        fullName: fullName.trim(),
        fieldOfStudy: fieldOfStudy.trim(),
      }),
    );
    window.localStorage.removeItem(DRAFT_KEY);
    router.replace("/discover");
  };

  return (
    <main className="pf-page-bg min-h-screen p-4">
      <div className="pf-page-content mx-auto flex min-h-[calc(100vh-2rem)] max-w-[700px] items-center justify-center">
        <div className="w-full max-w-[600px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
          <div className="mb-5 h-[2px] w-full overflow-hidden rounded-full bg-[var(--border)]">
            <div className="h-full w-full rounded-full bg-[var(--accent)]" />
          </div>

          <div className="mb-2 flex justify-end">
            <a
              href="#"
              onClick={(e) => {
                e.preventDefault();
                skipOnboarding();
              }}
              className="text-sm text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
            >
              Skip for now →
            </a>
          </div>

          <section className="space-y-6">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--accent)] text-xl font-bold text-white">
              PF
            </div>

            <div className="text-center">
              <h1 className="text-3xl font-semibold text-[var(--text-primary)]">Welcome to PathFinder</h1>
              <p className="mt-1 text-[var(--accent-bright)]">Your AI scholarship advisor</p>
            </div>

            <div className="space-y-4">
              <Field label="Full Name">
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </Field>

              <Field label="What do you want to study?">
                <Input
                  value={fieldOfStudy}
                  onChange={(e) => setFieldOfStudy(e.target.value)}
                  placeholder="e.g. Business, Computer Science, Medicine"
                />
              </Field>
            </div>

            {error && <p className="text-sm text-[var(--red)]">{error}</p>}

            <Button className="h-11 w-full text-base" onClick={saveAndContinue}>
              Find My Matches -&gt;
            </Button>
          </section>
        </div>
      </div>
    </main>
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
