"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Lock,
  Plus,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui";
import { useApp } from "@/context/app-context";
import { competitions, fellowships, programs } from "@/lib/data";
import type { Competition, Fellowship, Profile, Program, Scholarship } from "@/lib/types";
import { cn, daysUntil, parseDeadline } from "@/lib/utils";

type TabId = "scholarships" | "programs" | "competitions" | "fellowships";
type DisplayScholarship = Scholarship & { officialUrl?: string };
type DisplayProgram = Program & { officialUrl?: string };
type DisplayCompetition = Competition & { officialUrl?: string };
type DisplayFellowship = Fellowship & { officialUrl?: string };

// ─── Helpers ─────────────────────────────────────────────────────────────────

function matchBadgeCls(n: number) {
  if (n >= 80) return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  if (n >= 60) return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  return "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200";
}

function smartDeadline(days: number, deadline: string): { label: string; cls: string } {
  if (days < 0) {
    const nd = parseDeadline(deadline);
    nd.setFullYear(nd.getFullYear() + 1);
    return {
      label: `Closed — next cycle expected ${nd.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`,
      cls: "text-zinc-400",
    };
  }
  if (days < 30) return { label: `Closes in ${days} days`, cls: "font-medium text-red-500" };
  if (days < 60)
    return { label: `Closing soon — ${days} days left`, cls: "font-medium text-amber-500" };
  if (days < 120) return { label: `Closes in ${days} days`, cls: "text-emerald-600" };
  return { label: `Closes in ~${Math.round(days / 30)} months`, cls: "text-emerald-600" };
}

function toUiDeadline(deadlineIso?: string, deadlineRaw?: string): string {
  if (deadlineIso && /^\d{4}-\d{2}-\d{2}$/.test(deadlineIso)) {
    const [year, month, day] = deadlineIso.split("-");
    return `${day}.${month}.${year}`;
  }
  if (deadlineRaw) {
    const d = new Date(deadlineRaw);
    if (!Number.isNaN(d.getTime())) {
      const day = String(d.getDate()).padStart(2, "0");
      const month = String(d.getMonth() + 1).padStart(2, "0");
      const year = d.getFullYear();
      return `${day}.${month}.${year}`;
    }
  }
  return "31.12.2099";
}

function countryFlag(country?: string) {
  const c = (country || "").toLowerCase();
  if (c.includes("uk")) return "🇬🇧";
  if (c.includes("germany")) return "🇩🇪";
  if (c.includes("netherlands")) return "🇳🇱";
  if (c.includes("usa") || c.includes("united states")) return "🇺🇸";
  if (c.includes("korea")) return "🇰🇷";
  if (c.includes("uzbek")) return "🇺🇿";
  if (c.includes("eu") || c.includes("europe")) return "🇪🇺";
  return "🌍";
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const router = useRouter();
  const {
    scholarships,
    aiMatchOpportunities,
    aiMatches,
    runAiMatch,
    addScholarshipToPlanner,
    profile,
    lastAiMatchAt,
  } = useApp();

  const hasApiOpportunities = aiMatchOpportunities.length > 0;
  const apiScholarships = useMemo(
    () =>
      aiMatchOpportunities
        .filter((o) => o.category === "scholarship")
        .map(
          (o): DisplayScholarship => ({
            id: o.id,
            name: o.title,
            country: o.country || "Global",
            flag: countryFlag(o.country),
            funding: o.amount_text || o.funding_type || "Funding details not provided",
            deadline: toUiDeadline(o.deadline_iso, o.deadline_raw),
            degree: o.degree_level?.join("/") || "Any",
            tags: o.tags || [],
            fieldHints: [],
            languageHints: [],
            officialUrl: o.official_url,
          }),
        ),
    [aiMatchOpportunities],
  );
  const apiPrograms = useMemo(
    () =>
      aiMatchOpportunities
        .filter((o) => o.category === "program")
        .map(
          (o): DisplayProgram => ({
            id: o.id,
            name: o.title,
            country: o.country || "Global",
            flag: countryFlag(o.country),
            duration: "See details",
            field: o.tags?.[0] || "Any field",
            deadline: toUiDeadline(o.deadline_iso, o.deadline_raw),
            funding: o.amount_text || o.funding_type || "Funding details not provided",
            tags: o.tags || [],
            officialUrl: o.official_url,
          }),
        ),
    [aiMatchOpportunities],
  );
  const apiCompetitions = useMemo(
    () =>
      aiMatchOpportunities
        .filter((o) => o.category === "competition")
        .map(
          (o): DisplayCompetition => ({
            id: o.id,
            name: o.title,
            scope: o.country || "Global",
            flag: countryFlag(o.country),
            field: o.tags?.[0] || "Any field",
            prize: o.amount_text || "Prize details not provided",
            deadline: toUiDeadline(o.deadline_iso, o.deadline_raw),
            tags: o.tags || [],
            officialUrl: o.official_url,
          }),
        ),
    [aiMatchOpportunities],
  );
  const apiFellowships = useMemo(
    () =>
      aiMatchOpportunities
        .filter((o) => o.category === "fellowship")
        .map(
          (o): DisplayFellowship => ({
            id: o.id,
            name: o.title,
            country: o.country || "Global",
            flag: countryFlag(o.country),
            focus: o.match_reason || "See details",
            funding: o.amount_text || o.funding_type || "Funding details not provided",
            deadline: toUiDeadline(o.deadline_iso, o.deadline_raw),
            tags: o.tags || [],
            officialUrl: o.official_url,
          }),
        ),
    [aiMatchOpportunities],
  );

  const displayScholarships: DisplayScholarship[] = hasApiOpportunities ? apiScholarships : scholarships;
  const displayPrograms: DisplayProgram[] = hasApiOpportunities ? apiPrograms : programs;
  const displayCompetitions: DisplayCompetition[] = hasApiOpportunities ? apiCompetitions : competitions;
  const displayFellowships: DisplayFellowship[] = hasApiOpportunities ? apiFellowships : fellowships;

  const opportunityCount =
    displayScholarships.length +
    displayPrograms.length +
    displayCompetitions.length +
    displayFellowships.length;

  const [activeTab, setActiveTab] = useState<TabId>("scholarships");
  const [search, setSearch] = useState("");
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>([]);
  const [fundingFilter, setFundingFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showOnlyMatches, setShowOnlyMatches] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<number | null>(null);
  const [isMatchLoading, setIsMatchLoading] = useState(false);
  const overlayTimerRef = useRef<number | null>(null);

  const isProfileComplete = !!(profile?.fullName?.trim());
  const hasMatches = Object.keys(aiMatches).length > 0;

  const strongMatchCount = useMemo(
    () => displayScholarships.filter((s) => (aiMatches[s.id] || 0) >= 70).length,
    [displayScholarships, aiMatches],
  );

  useEffect(
    () => () => {
      if (overlayTimerRef.current != null) {
        window.clearInterval(overlayTimerRef.current);
      }
    },
    [],
  );

  const onRunAiMatch = async () => {
    if (isMatchLoading) return;
    console.log("[AI] Analyze My Matches clicked", {
      source: "discover.match-banner",
      profileName: profile?.fullName || null,
    });
    setIsMatchLoading(true);
    setOverlayPhase(0);
    overlayTimerRef.current = window.setInterval(() => {
      setOverlayPhase((prev) => ((prev ?? -1) + 1) % 3);
    }, 1100);
    try {
      await runAiMatch();
    } finally {
      if (overlayTimerRef.current != null) {
        window.clearInterval(overlayTimerRef.current);
        overlayTimerRef.current = null;
      }
      setOverlayPhase(null);
      setIsMatchLoading(false);
    }
  };

  // ── Filtered lists ────────────────────────────────────────────────────────

  const filteredScholarships = useMemo(() => {
    let result = displayScholarships.filter((s) => {
      if (search) {
        const q = search.toLowerCase();
        const hit =
          s.name.toLowerCase().includes(q) ||
          s.country.toLowerCase().includes(q) ||
          s.tags.some((t) => t.toLowerCase().includes(q));
        if (!hit) return false;
      }
      if (selectedCountries.length > 0) {
        const ok = selectedCountries.some(
          (c) =>
            s.country.toLowerCase().includes(c.toLowerCase()) ||
            (c === "EU" &&
              ["Germany", "Netherlands", "France", "Belgium"].some((ec) =>
                s.country.includes(ec),
              )),
        );
        if (!ok) return false;
      }
      if (statusFilter === "Open" && daysUntil(s.deadline) < 0) return false;
      if (
        statusFilter === "Closing Soon" &&
        (daysUntil(s.deadline) < 0 || daysUntil(s.deadline) > 60)
      )
        return false;
      if (selectedDegrees.length > 0) {
        const ok = selectedDegrees.some((d) =>
          s.degree.toLowerCase().includes(d.toLowerCase()),
        );
        if (!ok) return false;
      }
      if (fundingFilter === "Full Funding" && !s.funding.toLowerCase().includes("full"))
        return false;
      if (fundingFilter === "Partial" && !s.funding.toLowerCase().includes("partial"))
        return false;
      if (showOnlyMatches && !aiMatches[s.id]) return false;
      return true;
    });

    if (hasMatches) {
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    }
    return result;
  }, [
    displayScholarships,
    search,
    selectedCountries,
    statusFilter,
    selectedDegrees,
    fundingFilter,
    showOnlyMatches,
    aiMatches,
    hasMatches,
  ]);

  const filteredPrograms = useMemo(() => {
    let result = displayPrograms.filter((p) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.country.toLowerCase().includes(q) &&
          !p.field.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !aiMatches[p.id]) return false;
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, aiMatches, hasMatches, displayPrograms]);

  const filteredCompetitions = useMemo(() => {
    let result = displayCompetitions.filter((c) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.scope.toLowerCase().includes(q) &&
          !c.field.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !aiMatches[c.id]) return false;
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, aiMatches, hasMatches, displayCompetitions]);

  const filteredFellowships = useMemo(() => {
    let result = displayFellowships.filter((f) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !f.country.toLowerCase().includes(q) &&
          !f.focus.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !aiMatches[f.id]) return false;
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, aiMatches, hasMatches, displayFellowships]);

  const totalSearchCount = search
    ? filteredScholarships.length +
      filteredPrograms.length +
      filteredCompetitions.length +
      filteredFellowships.length
    : null;

  const tabs: { id: TabId; label: string; count: number }[] = [
    { id: "scholarships", label: "Scholarships", count: filteredScholarships.length },
    { id: "programs", label: "Programs", count: filteredPrograms.length },
    { id: "competitions", label: "Competitions", count: filteredCompetitions.length },
    { id: "fellowships", label: "Fellowships", count: filteredFellowships.length },
  ];

  return (
    <div className="space-y-4 pb-8">
      {isMatchLoading && overlayPhase !== null && (
        <AiOverlay phase={overlayPhase} opportunityCount={opportunityCount} />
      )}

      <MatchBanner
        isProfileComplete={isProfileComplete}
        hasMatches={hasMatches}
        strongMatchCount={strongMatchCount}
        profile={profile}
        lastAiMatchAt={lastAiMatchAt}
        isRunning={isMatchLoading}
        onRunMatch={onRunAiMatch}
      />

      {/* ── Search ── */}
      <div className="space-y-1.5">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, country, or field…"
            className="w-full rounded-xl border border-zinc-200 bg-white py-2.5 pl-9 pr-10 text-sm shadow-sm outline-none placeholder:text-zinc-400 focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100/60"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {search && totalSearchCount !== null && (
          <p className="pl-1 text-xs text-zinc-500">
            Showing{" "}
            <span className="font-semibold text-zinc-700">{totalSearchCount}</span> result
            {totalSearchCount !== 1 ? "s" : ""} across all categories
          </p>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="border-b border-zinc-200">
        <div className="flex">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative px-4 py-2.5 text-sm font-medium transition",
                activeTab === tab.id
                  ? "text-indigo-700 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-indigo-500"
                  : "text-zinc-500 hover:text-zinc-800",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
                  activeTab === tab.id
                    ? "bg-indigo-100 text-indigo-700"
                    : "bg-zinc-100 text-zinc-500",
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Filters (scholarships only) ── */}
      {activeTab === "scholarships" && (
        <FilterBar
          selectedCountries={selectedCountries}
          setSelectedCountries={setSelectedCountries}
          selectedDegrees={selectedDegrees}
          setSelectedDegrees={setSelectedDegrees}
          fundingFilter={fundingFilter}
          setFundingFilter={setFundingFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          showOnlyMatches={showOnlyMatches}
          setShowOnlyMatches={setShowOnlyMatches}
          hasAnyMatches={hasMatches}
        />
      )}

      {/* ── Content ── */}
      {!isProfileComplete ? (
        <EmptyState scholarships={scholarships} onGoToProfile={() => router.push("/profile")} />
      ) : (
        <>
          {activeTab === "scholarships" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredScholarships.map((s) => (
                <ScholarshipCard
                  key={s.id}
                  scholarship={s}
                  match={aiMatches[s.id]}
                  hasMatches={hasMatches}
                  onAdd={() => addScholarshipToPlanner(s.id)}
                  officialUrl={s.officialUrl}
                />
              ))}
              {filteredScholarships.length === 0 && (
                <p className="col-span-full py-12 text-center text-sm text-zinc-400">
                  No scholarships match your current filters.
                </p>
              )}
            </div>
          )}

          {activeTab === "programs" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredPrograms.map((p) => (
                <ProgramCard
                  key={p.id}
                  program={p}
                  match={aiMatches[p.id]}
                  hasMatches={hasMatches}
                  officialUrl={p.officialUrl}
                />
              ))}
            </div>
          )}

          {activeTab === "competitions" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredCompetitions.map((c) => (
                <CompetitionCard
                  key={c.id}
                  competition={c}
                  match={aiMatches[c.id]}
                  hasMatches={hasMatches}
                  officialUrl={c.officialUrl}
                />
              ))}
            </div>
          )}

          {activeTab === "fellowships" && (
            <div className="grid gap-4 sm:grid-cols-2">
              {filteredFellowships.map((f) => (
                <FellowshipCard
                  key={f.id}
                  fellowship={f}
                  match={aiMatches[f.id]}
                  hasMatches={hasMatches}
                  officialUrl={f.officialUrl}
                />
              ))}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── AI Overlay ───────────────────────────────────────────────────────────────

function AiOverlay({
  phase,
  opportunityCount,
}: {
  phase: number;
  opportunityCount: number;
}) {
  const messages = [
    "Reading your profile…",
    `Scanning ${opportunityCount} opportunities across 4 categories…`,
    "Ranking by your probability of winning…",
  ];
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-zinc-900/75 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-2xl bg-white px-8 py-10 text-center shadow-2xl">
        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg">
          <Sparkles className="h-7 w-7 animate-pulse text-white" />
        </div>
        <h3 className="text-xl font-bold text-zinc-900">PathFinder AI</h3>
        <p className="mt-0.5 text-sm text-zinc-500">
          Matching you with your best opportunities
        </p>
        <p className="mt-6 h-5 text-sm font-medium text-indigo-700 transition-all duration-500">
          {messages[phase]}
        </p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-zinc-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-700 ease-out"
            style={{ width: `${((phase + 1) / 3) * 100}%` }}
          />
        </div>
        <p className="mt-1.5 text-xs text-zinc-400">Step {phase + 1} of 3</p>
      </div>
    </div>
  );
}

// ─── Match Banner ─────────────────────────────────────────────────────────────

function MatchBanner({
  isProfileComplete,
  hasMatches,
  strongMatchCount,
  profile,
  lastAiMatchAt,
  isRunning,
  onRunMatch,
}: {
  isProfileComplete: boolean;
  hasMatches: boolean;
  strongMatchCount: number;
  profile: Profile;
  lastAiMatchAt: number | null;
  isRunning: boolean;
  onRunMatch: () => void | Promise<void>;
}) {
  const fieldLabel = profile.fieldOfStudy || profile.intendedField || null;
  const testLabel =
    (profile.testScores || []).length > 0
      ? `${profile.testScores[0].test} ${profile.testScores[0].score}`
      : null;
  const countryLabel =
    (profile.targetCountries || []).length > 0
      ? `targeting ${profile.targetCountries.slice(0, 2).join(" & ")}`
      : null;

  return (
    <div className="rounded-xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50/60 p-5 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 md:flex-1">
          <h1 className="text-xl font-bold text-zinc-900">
            {hasMatches
              ? `PathFinder found ${strongMatchCount} strong match${strongMatchCount !== 1 ? "es" : ""} for you`
              : isProfileComplete
                ? "Let AI find your best opportunities"
                : "Discover Scholarships, Programs & More"}
          </h1>

          {isProfileComplete ? (
            <p className="text-sm text-zinc-600">
              Based on your profile
              {fieldLabel ? (
                <>
                  {" — "}
                  <span className="font-medium text-zinc-800">{fieldLabel}</span>
                </>
              ) : null}
              {profile.gpa ? (
                <>
                  {", GPA "}
                  <span className="font-medium text-zinc-800">{profile.gpa}</span>
                </>
              ) : null}
              {testLabel ? (
                <>
                  {", "}
                  <span className="font-medium text-zinc-800">{testLabel}</span>
                </>
              ) : null}
              {countryLabel ? (
                <>
                  {", "}
                  <span className="font-medium text-zinc-800">{countryLabel}</span>
                </>
              ) : null}
            </p>
          ) : (
            <p className="text-sm text-zinc-600">
              <Link
                href="/profile"
                className="font-medium text-indigo-600 underline-offset-2 hover:underline"
              >
                Complete your profile
              </Link>{" "}
              to get personalized AI matches.
            </p>
          )}

          {hasMatches && lastAiMatchAt != null && (
            <p className="text-xs text-zinc-400">
              Last analyzed:{" "}
              {new Date(lastAiMatchAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </p>
          )}
        </div>

        {/* CTA button — full width mobile, auto on desktop */}
        <button
          type="button"
          onClick={onRunMatch}
          disabled={isRunning}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200/60 transition hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98] md:w-auto"
        >
          <Sparkles className="h-4 w-4" />
          {isRunning
            ? "Analyzing..."
            : hasMatches
              ? "Re-analyze My Matches"
              : "Analyze My Matches"}
        </button>
      </div>
    </div>
  );
}

// ─── Filter Bar (single compact row) ─────────────────────────────────────────

function FilterBar({
  selectedCountries,
  setSelectedCountries,
  selectedDegrees,
  setSelectedDegrees,
  fundingFilter,
  setFundingFilter,
  statusFilter,
  setStatusFilter,
  showOnlyMatches,
  setShowOnlyMatches,
  hasAnyMatches,
}: {
  selectedCountries: string[];
  setSelectedCountries: (v: string[]) => void;
  selectedDegrees: string[];
  setSelectedDegrees: (v: string[]) => void;
  fundingFilter: string;
  setFundingFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  showOnlyMatches: boolean;
  setShowOnlyMatches: (v: boolean) => void;
  hasAnyMatches: boolean;
}) {
  const chipCls = (active: boolean) =>
    cn(
      "rounded-full border px-3 py-1.5 text-xs font-medium transition",
      active
        ? "border-indigo-300 bg-indigo-100 text-indigo-700"
        : "border-zinc-200 bg-white text-zinc-600 hover:bg-zinc-50",
    );

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3 py-2.5 shadow-sm">
      {/* Country — multi-select searchable dropdown */}
      <MultiDropdown
        label="Country"
        options={["UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan"]}
        selectedValues={selectedCountries}
        onChange={setSelectedCountries}
        searchable
      />

      {/* Degree — multi-select dropdown */}
      <MultiDropdown
        label="Degree"
        options={["Bachelor", "Masters", "PhD", "Fellowship", "Short Program"]}
        selectedValues={selectedDegrees}
        onChange={setSelectedDegrees}
      />

      {/* Funding — single-select dropdown */}
      <SingleDropdown
        label="Funding"
        options={["Full Funding", "Partial", "Any"]}
        value={fundingFilter}
        onChange={setFundingFilter}
      />

      {/* Divider */}
      <span className="h-5 w-px bg-zinc-200" />

      {/* Status chips */}
      {["All", "Open", "Closing Soon"].map((s) => (
        <button
          key={s}
          type="button"
          onClick={() => setStatusFilter(s)}
          className={chipCls(statusFilter === s)}
        >
          {s}
        </button>
      ))}

      {/* Divider */}
      <span className="h-5 w-px bg-zinc-200" />

      {/* Matched only toggle */}
      <button
        type="button"
        onClick={() => hasAnyMatches && setShowOnlyMatches(!showOnlyMatches)}
        className={cn(
          "flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition",
          showOnlyMatches && hasAnyMatches
            ? "border-violet-300 bg-violet-50 text-violet-700"
            : "border-zinc-200 bg-white text-zinc-500",
          !hasAnyMatches && "cursor-not-allowed opacity-40",
        )}
        title={hasAnyMatches ? undefined : "Run AI match first"}
      >
        <Sparkles className="h-3 w-3" />
        Matched only
        {/* pill toggle */}
        <span
          className={cn(
            "relative ml-0.5 flex h-4 w-7 items-center rounded-full transition-colors",
            showOnlyMatches && hasAnyMatches ? "bg-violet-500" : "bg-zinc-300",
          )}
        >
          <span
            className={cn(
              "absolute h-3 w-3 rounded-full bg-white shadow transition-transform",
              showOnlyMatches && hasAnyMatches ? "translate-x-3.5" : "translate-x-0.5",
            )}
          />
        </span>
      </button>
    </div>
  );
}

// ─── Multi-select dropdown ────────────────────────────────────────────────────

function MultiDropdown({
  label,
  options,
  selectedValues,
  onChange,
  searchable = false,
}: {
  label: string;
  options: string[];
  selectedValues: string[];
  onChange: (v: string[]) => void;
  searchable?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const visible = searchable && query
    ? options.filter((o) => o.toLowerCase().includes(query.toLowerCase()))
    : options;

  const toggle = (opt: string) => {
    onChange(
      selectedValues.includes(opt)
        ? selectedValues.filter((v) => v !== opt)
        : [...selectedValues, opt],
    );
  };

  const isActive = selectedValues.length > 0;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition",
          isActive || open
            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50",
        )}
      >
        {isActive ? `${label} (${selectedValues.length})` : label}
        <ChevronDown
          className={cn("h-3.5 w-3.5 opacity-60 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-52 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
          {searchable && (
            <div className="border-b border-zinc-100 p-2">
              <input
                autoFocus
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search…"
                className="w-full rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs outline-none focus:border-indigo-400"
              />
            </div>
          )}
          <div className="max-h-52 overflow-y-auto p-1">
            {/* All option */}
            <button
              type="button"
              onClick={() => { onChange([]); setQuery(""); }}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition",
                selectedValues.length === 0
                  ? "bg-indigo-50 text-indigo-700"
                  : "text-zinc-600 hover:bg-zinc-50",
              )}
            >
              <span
                className={cn(
                  "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition",
                  selectedValues.length === 0
                    ? "border-indigo-500 bg-indigo-500"
                    : "border-zinc-300",
                )}
              >
                {selectedValues.length === 0 && <Check className="h-2.5 w-2.5 text-white" />}
              </span>
              All
            </button>

            {visible.map((opt) => {
              const sel = selectedValues.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggle(opt)}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition",
                    sel ? "bg-indigo-50 text-indigo-700" : "text-zinc-700 hover:bg-zinc-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded border transition",
                      sel ? "border-indigo-500 bg-indigo-500" : "border-zinc-300 bg-white",
                    )}
                  >
                    {sel && <Check className="h-2.5 w-2.5 text-white" />}
                  </span>
                  {opt}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Single-select dropdown ───────────────────────────────────────────────────

function SingleDropdown({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (v: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const isActive = !!value;

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={cn(
          "flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-medium transition",
          isActive || open
            ? "border-indigo-300 bg-indigo-50 text-indigo-700"
            : "border-zinc-200 bg-white text-zinc-700 hover:border-zinc-300 hover:bg-zinc-50",
        )}
      >
        {isActive ? `${label}: ${value}` : label}
        <ChevronDown
          className={cn("h-3.5 w-3.5 opacity-60 transition-transform", open && "rotate-180")}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full z-40 mt-1.5 w-44 overflow-hidden rounded-xl border border-zinc-200 bg-white shadow-lg">
          <div className="p-1">
            {["", ...options].map((opt) => {
              const sel = value === opt;
              const display = opt || `All ${label}`;
              return (
                <button
                  key={opt || "__all__"}
                  type="button"
                  onClick={() => { onChange(opt); setOpen(false); }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition",
                    sel ? "bg-indigo-50 text-indigo-700" : "text-zinc-700 hover:bg-zinc-50",
                  )}
                >
                  <span
                    className={cn(
                      "flex h-4 w-4 shrink-0 items-center justify-center rounded-full border transition",
                      sel ? "border-indigo-500 bg-indigo-500" : "border-zinc-300",
                    )}
                  >
                    {sel && <Check className="h-2.5 w-2.5 text-white" />}
                  </span>
                  {display}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Urgency ribbon ───────────────────────────────────────────────────────────

function UrgencyRibbon({ days }: { days: number }) {
  if (days < 0 || days >= 30) return null;
  return (
    <div
      className={cn(
        "flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white",
        days < 7 ? "bg-red-500" : "bg-amber-500",
      )}
    >
      <Zap className="h-3 w-3" />⚡ Closes in {days} day{days !== 1 ? "s" : ""}
    </div>
  );
}

// ─── Match badge ──────────────────────────────────────────────────────────────

function MatchBadge({
  match,
  hasMatches,
}: {
  match?: number;
  hasMatches: boolean;
}) {
  if (match !== undefined) {
    return (
      <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold", matchBadgeCls(match))}>
        {match}% match
      </span>
    );
  }
  if (!hasMatches) {
    return (
      <span className="flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-400 ring-1 ring-zinc-200">
        <Lock className="h-3 w-3" />
        Match
      </span>
    );
  }
  return null;
}

// ─── Scholarship Card ─────────────────────────────────────────────────────────

function ScholarshipCard({
  scholarship,
  match,
  hasMatches,
  onAdd,
  officialUrl,
}: {
  scholarship: Scholarship;
  match?: number;
  hasMatches: boolean;
  onAdd: () => void;
  officialUrl?: string;
}) {
  const days = daysUntil(scholarship.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, scholarship.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-zinc-900">
          {scholarship.name}
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          {scholarship.flag} {scholarship.country}
        </p>
        <p className="mt-2 text-sm font-medium text-zinc-800">{scholarship.funding}</p>
        <p className={cn("mt-1 text-xs", deadlineCls)}>{deadlineLabel}</p>

        <div className="mt-3 flex flex-wrap gap-1">
          {scholarship.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex gap-2 pt-4">
          <Button onClick={onAdd} className="flex-1 text-xs">
            <Plus className="mr-1 h-3.5 w-3.5" />
            Add to Planner
          </Button>
          <Button
            variant="outline"
            className="flex-1 text-xs"
            disabled={!officialUrl}
            onClick={() => {
              if (!officialUrl) return;
              window.open(officialUrl, "_blank", "noopener,noreferrer");
            }}
          >
            View Details
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Program Card ─────────────────────────────────────────────────────────────

function ProgramCard({
  program,
  match,
  hasMatches,
  officialUrl,
}: {
  program: Program;
  match?: number;
  hasMatches: boolean;
  officialUrl?: string;
}) {
  const days = daysUntil(program.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, program.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-zinc-900">
          {program.name}
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          {program.flag} {program.country}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-zinc-700">
          <span>⏱ {program.duration}</span>
          <span>📚 {program.field}</span>
        </div>
        <p className="mt-1 text-sm font-medium text-indigo-700">{program.funding}</p>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {program.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-4">
          <Button
            variant="outline"
            className="w-full text-xs"
            disabled={!officialUrl}
            onClick={() => {
              if (!officialUrl) return;
              window.open(officialUrl, "_blank", "noopener,noreferrer");
            }}
          >
            View Details <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Competition Card ─────────────────────────────────────────────────────────

function CompetitionCard({
  competition,
  match,
  hasMatches,
  officialUrl,
}: {
  competition: Competition;
  match?: number;
  hasMatches: boolean;
  officialUrl?: string;
}) {
  const days = daysUntil(competition.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, competition.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-zinc-900">
          {competition.name}
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          {competition.flag} {competition.scope}
        </p>
        <p className="mt-2 text-sm text-zinc-700">📚 {competition.field}</p>
        <div className="mt-1 flex items-center gap-1.5">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-sm font-semibold text-amber-700">{competition.prize}</span>
        </div>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {competition.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-4">
          <Button
            variant="outline"
            className="w-full text-xs"
            disabled={!officialUrl}
            onClick={() => {
              if (!officialUrl) return;
              window.open(officialUrl, "_blank", "noopener,noreferrer");
            }}
          >
            View Details <ChevronRight className="ml-1 h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Fellowship Card ──────────────────────────────────────────────────────────

function FellowshipCard({
  fellowship,
  match,
  hasMatches,
  officialUrl,
}: {
  fellowship: Fellowship;
  match?: number;
  hasMatches: boolean;
  officialUrl?: string;
}) {
  const days = daysUntil(fellowship.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, fellowship.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-zinc-900">
          {fellowship.name}
        </h3>
        <p className="mt-1 text-sm text-zinc-500">
          {fellowship.flag} {fellowship.country}
        </p>
        <p className="mt-2 text-sm text-zinc-700">🎯 {fellowship.focus}</p>
        <p className="mt-1 text-sm font-medium text-indigo-700">{fellowship.funding}</p>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {fellowship.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600"
            >
              {tag}
            </span>
          ))}
        </div>
        <div className="mt-auto pt-4">
          <Button
            variant="outline"
            className="w-full text-xs"
            disabled={!officialUrl}
            onClick={() => {
              if (!officialUrl) return;
              window.open(officialUrl, "_blank", "noopener,noreferrer");
            }}
          >
            <Users className="mr-1 h-3.5 w-3.5" />
            Learn More
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Empty State ──────────────────────────────────────────────────────────────

function EmptyState({
  scholarships,
  onGoToProfile,
}: {
  scholarships: Scholarship[];
  onGoToProfile: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-dashed border-indigo-200 bg-indigo-50/40 p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-500">
          <Sparkles className="h-6 w-6 text-white" />
        </div>
        <h2 className="text-lg font-semibold text-zinc-900">
          Complete your profile to unlock AI matching
        </h2>
        <p className="mt-2 text-sm text-zinc-500">
          PathFinder needs to know your background before it can find your best opportunities.
        </p>
        <Button onClick={onGoToProfile} className="mt-4 gap-1.5">
          Complete Profile <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <p className="text-center text-xs text-zinc-400">
        All opportunities — match scores locked until profile is complete
      </p>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {scholarships.map((s) => {
          const days = daysUntil(s.deadline);
          const { label, cls } = smartDeadline(days, s.deadline);
          return (
            <div
              key={s.id}
              className="relative overflow-hidden rounded-xl bg-white opacity-75 shadow-sm ring-1 ring-zinc-200/60"
            >
              <UrgencyRibbon days={days} />
              <div className="p-4">
                <div className="absolute right-3 top-3 flex items-center gap-1 rounded-full bg-zinc-100 px-2 py-1 text-xs text-zinc-400 ring-1 ring-zinc-200">
                  <Lock className="h-3 w-3" />
                  Match
                </div>
                <h3 className="pr-16 text-[15px] font-semibold text-zinc-900">{s.name}</h3>
                <p className="mt-1 text-sm text-zinc-500">
                  {s.flag} {s.country}
                </p>
                <p className="mt-2 text-sm text-zinc-700">{s.funding}</p>
                <p className={cn("mt-1 text-xs", cls)}>{label}</p>
                <div className="mt-3 flex flex-wrap gap-1">
                  {s.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-600"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
