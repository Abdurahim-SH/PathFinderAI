"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Input, Select } from "@/components/ui";
import { useApp } from "@/context/app-context";

const PROFILE_KEY = "pathfinder.profile";
const DRAFT_KEY = "pathfinder.onboardingDraft";
const STUDY_FIELDS = [
  "Business",
  "Computer Science",
  "Medicine",
  "Engineering",
  "Law",
  "Economics",
  "Data Science",
  "International Relations",
];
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
const TARGET_COUNTRY_OPTIONS = ["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan"];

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
  languages: [],
  experience: "",
  goals: "",
  age: 0,
  country: "",
  degreeLevel: "",
};

export default function OnboardingPage() {
  const router = useRouter();
  const { syncProfile, runAiMatch } = useApp();
  const [fullName, setFullName] = useState("");
  const [fieldOfStudy, setFieldOfStudy] = useState("");
  const [nationality, setNationality] = useState("");
  const [intendedDegree, setIntendedDegree] = useState("");
  const [gpa, setGpa] = useState("");
  const [targetCountry, setTargetCountry] = useState("");
  const [testType, setTestType] = useState("None yet");
  const [testScore, setTestScore] = useState("");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const saveAndContinue = async () => {
    if (!fullName.trim() || !fieldOfStudy.trim() || !intendedDegree) {
      setError("Full Name, Field of Study, and Intended Degree are required.");
      return;
    }
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError("");
    const parsedCountries = targetCountry ? [targetCountry] : [];
    const parsedTestScores =
      testType !== "None yet" && testScore.trim()
        ? [{ test: testType, score: testScore.trim() }]
        : [];
    const nextProfile = {
      ...EMPTY_PROFILE,
      fullName: fullName.trim(),
      fieldOfStudy: fieldOfStudy.trim(),
      nationality: nationality.trim(),
      countryOfResidence: nationality.trim(),
      gpa: gpa.trim(),
      intendedDegree,
      intendedField: fieldOfStudy.trim(),
      targetCountries: parsedCountries,
      testScores: parsedTestScores,
      country: nationality.trim(),
      degreeLevel: intendedDegree,
    };
    try {
      console.log("[Onboarding] Match request profile payload:", nextProfile);
      syncProfile(nextProfile);
      window.localStorage.setItem(
        PROFILE_KEY,
        JSON.stringify({
          ...nextProfile,
        }),
      );
      window.localStorage.removeItem(DRAFT_KEY);
      await runAiMatch();
      const rawMatchResponse = window.localStorage.getItem("pathfinder.aiMatchResponse");
      if (rawMatchResponse) {
        try {
          console.log("[Onboarding] Match response snapshot:", JSON.parse(rawMatchResponse));
        } catch {
          console.log("[Onboarding] Match response snapshot (raw):", rawMatchResponse);
        }
      } else {
        console.log("[Onboarding] Match response snapshot: none");
      }
      router.replace("/discover");
    } catch {
      setError("Could not run AI matching right now. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="pf-page-bg min-h-screen p-4">
      <div className="pf-page-content mx-auto flex min-h-[calc(100vh-2rem)] max-w-[700px] items-center justify-center">
        <div className="w-full max-w-[600px] rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 md:p-8">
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
                  placeholder="e.g. John Doe"
                  required
                />
              </Field>

              <Field label="What do you want to study?">
                <Select value={fieldOfStudy} onChange={(e) => setFieldOfStudy(e.target.value)}>
                  <option value="">Select field</option>
                  {STUDY_FIELDS.map((field) => (
                    <option key={field} value={field}>
                      {field}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Intended Degree">
                <Select value={intendedDegree} onChange={(e) => setIntendedDegree(e.target.value)}>
                  <option value="">Select degree</option>
                  <option value="Bachelor">Bachelor</option>
                  <option value="Master">Master</option>
                  <option value="PhD">PhD</option>
                  <option value="MBA">MBA</option>
                </Select>
              </Field>

              <Field label="Nationality">
                <Select value={nationality} onChange={(e) => setNationality(e.target.value)}>
                  <option value="">Select nationality</option>
                  {COUNTRY_OPTIONS.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="GPA (optional)">
                <Input
                  value={gpa}
                  onChange={(e) => setGpa(e.target.value)}
                  placeholder="e.g. 87/100 or 3.8/4.0"
                />
              </Field>

              <Field label="Target Countries (optional)">
                <Select value={targetCountry} onChange={(e) => setTargetCountry(e.target.value)}>
                  <option value="">Select target country</option>
                  {TARGET_COUNTRY_OPTIONS.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </Select>
              </Field>

              <Field label="Language Test (optional)">
                <div className="grid gap-3 md:grid-cols-2">
                  <Select
                    value={testType}
                    onChange={(e) => {
                      setTestType(e.target.value);
                      if (e.target.value === "None yet") setTestScore("");
                    }}
                  >
                    <option value="None yet">None yet</option>
                    <option value="IELTS">IELTS</option>
                    <option value="TOEFL">TOEFL</option>
                    <option value="Duolingo">Duolingo</option>
                    <option value="SAT">SAT</option>
                    <option value="GRE">GRE</option>
                    <option value="GMAT">GMAT</option>
                    <option value="Other">Other</option>
                  </Select>
                  <Input
                    value={testScore}
                    onChange={(e) => setTestScore(e.target.value)}
                    placeholder="Score"
                    disabled={testType === "None yet"}
                  />
                </div>
              </Field>
            </div>

            {error && <p className="text-sm text-[var(--red)]">{error}</p>}

            <Button className="h-11 w-full text-base" onClick={saveAndContinue} disabled={isSubmitting}>
              {isSubmitting ? "Finding matches..." : "Find My Matches -&gt;"}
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
