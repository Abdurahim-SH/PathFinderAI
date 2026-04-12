"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Plus,
  Search,
  Sparkles,
  Trophy,
  Users,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui";
import { DiscoverSkeletonCard, LoadingDots, PremiumAiOverlay } from "@/components/loading-views";
import { useApp } from "@/context/app-context";
import { competitions, fellowships, programs } from "@/lib/data";
import type { Competition, Fellowship, Profile, Program, Scholarship } from "@/lib/types";
import { cn, daysUntil, parseDeadline } from "@/lib/utils";

type TabId = "scholarships" | "programs" | "competitions" | "fellowships";
type DisplayScholarship = Scholarship & { officialUrl?: string };
type DisplayProgram = Program & { officialUrl?: string };
type DisplayCompetition = Competition & { officialUrl?: string };
type DisplayFellowship = Fellowship & { officialUrl?: string };

const BASE_SCHOLARSHIPS: DisplayScholarship[] = [
  {
    id: "chevening",
    name: "Chevening Scholarship",
    country: "UK",
    flag: "🇬🇧",
    funding: "Full funding ~£18,000",
    deadline: "05.11.2026",
    degree: "Masters",
    tags: ["Masters", "Any nationality"],
    fieldHints: ["Business", "Leadership"],
    languageHints: ["English B2", "IELTS 6.5+"],
    officialUrl: "https://www.chevening.org",
  },
  {
    id: "erasmus-mundus",
    name: "Erasmus Mundus",
    country: "EU",
    flag: "🇪🇺",
    funding: "Full funding ~€1,400/month",
    deadline: "15.01.2027",
    degree: "Masters",
    tags: ["Masters", "Any nationality"],
    fieldHints: ["Any field", "Interdisciplinary"],
    languageHints: ["English B2", "IELTS 6.5+"],
    officialUrl: "https://www.eacea.ec.europa.eu/scholarships/emjmd-catalogue_en",
  },
  {
    id: "daad",
    name: "DAAD Scholarship",
    country: "Germany",
    flag: "🇩🇪",
    funding: "€850/month",
    deadline: "15.10.2026",
    degree: "Masters/PhD",
    tags: ["Masters", "PhD", "Any nationality"],
    fieldHints: ["Engineering", "Science"],
    languageHints: ["English B2", "German B1+"],
    officialUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships/",
  },
  {
    id: "holland",
    name: "Holland Scholarship",
    country: "Netherlands",
    flag: "🇳🇱",
    funding: "€5,000 one-time",
    deadline: "01.05.2026",
    degree: "Bachelor/Masters",
    tags: ["Bachelor", "Masters", "Non-EU"],
    fieldHints: ["Any field", "Business"],
    languageHints: ["English B2", "IELTS 6.0+"],
    officialUrl: "https://www.studyinnl.org/finances/holland-scholarship",
  },
  {
    id: "eyuf",
    name: "EYUF Scholarship",
    country: "Uzbekistan",
    flag: "🇺🇿",
    funding: "Up to $38,500/yr",
    deadline: "24.04.2026",
    degree: "Bachelor/Masters",
    tags: ["Bachelor", "Masters", "Uzbek citizens"],
    fieldHints: ["Any field", "Business"],
    languageHints: ["Uzbek", "English B1+"],
    officialUrl: "https://eyuf.uz/",
  },
  {
    id: "jean-monnet",
    name: "Jean Monnet Scholarship",
    country: "EU",
    flag: "🇪🇺",
    funding: "€12,000/yr",
    deadline: "01.03.2027",
    degree: "Masters",
    tags: ["Masters", "Any nationality"],
    fieldHints: ["Policy", "European studies"],
    languageHints: ["English B2", "English C1"],
    officialUrl: "https://www.ab.gov.tr/jean-monnet-scholarship-programme_51924_en.html",
  },
  {
    id: "gks",
    name: "Global Korea Scholarship",
    country: "South Korea",
    flag: "🇰🇷",
    funding: "Full funding",
    deadline: "01.03.2027",
    degree: "Bachelor/Masters",
    tags: ["Bachelor", "Masters", "Any nationality"],
    fieldHints: ["Any field", "STEM"],
    languageHints: ["English B2", "TOPIK optional"],
    officialUrl: "https://www.studyinkorea.go.kr/",
  },
  {
    id: "fulbright",
    name: "Fulbright Scholarship",
    country: "USA",
    flag: "🇺🇸",
    funding: "Full funding",
    deadline: "15.10.2026",
    degree: "Masters/PhD",
    tags: ["Masters", "PhD", "Non-US citizens"],
    fieldHints: ["Any field", "Leadership"],
    languageHints: ["English C1", "TOEFL/IELTS"],
    officialUrl: "https://foreign.fulbrightonline.org/",
  },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────

function matchBadgeCls(n: number) {
  if (n >= 80) return "border border-[var(--green)]/40 bg-[rgba(52,211,153,0.12)] text-[var(--green)]";
  if (n >= 60) return "border border-[var(--yellow)]/40 bg-[rgba(251,191,36,0.12)] text-[var(--yellow)]";
  return "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]";
}

function smartDeadline(days: number, deadline: string): { label: string; cls: string } {
  if (days < 0) {
    const nd = parseDeadline(deadline);
    nd.setFullYear(nd.getFullYear() + 1);
    return {
      label: `Closed — next cycle expected ${nd.toLocaleDateString("en-GB", { month: "short", year: "numeric" })}`,
      cls: "text-[var(--text-dim)]",
    };
  }
  if (days < 30) return { label: `Closes in ${days} days`, cls: "font-medium text-[var(--red)]" };
  if (days < 60)
    return { label: `Closing soon — ${days} days left`, cls: "font-medium text-[var(--yellow)]" };
  if (days < 120) return { label: `Closes in ${days} days`, cls: "text-[var(--green)]" };
  return { label: `Closes in ~${Math.round(days / 30)} months`, cls: "text-[var(--green)]" };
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
  const {
    scholarships,
    aiMatchOpportunities,
    aiMatches,
    runAiMatch,
    addScholarshipToPlanner,
    plannerItems,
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

  const displayScholarships: DisplayScholarship[] = useMemo(() => {
    const byId = new Map<string, DisplayScholarship>();
    const byName = new Map<string, string>();
    for (const item of BASE_SCHOLARSHIPS) {
      byId.set(item.id, item);
      byName.set(item.name.trim().toLowerCase(), item.id);
    }
    if (hasApiOpportunities) {
      for (const item of apiScholarships) {
        const normalized = item.name.trim().toLowerCase();
        const existingId = byName.get(normalized);
        if (existingId) {
          byId.set(existingId, { ...byId.get(existingId)!, ...item, id: existingId });
          continue;
        }
        byId.set(item.id, item);
      }
    }
    return Array.from(byId.values());
  }, [apiScholarships, hasApiOpportunities]);
  const displayPrograms: DisplayProgram[] = hasApiOpportunities ? apiPrograms : programs;
  const displayCompetitions: DisplayCompetition[] = hasApiOpportunities ? apiCompetitions : competitions;
  const displayFellowships: DisplayFellowship[] = hasApiOpportunities ? apiFellowships : fellowships;

  const [activeTab, setActiveTab] = useState<TabId>("scholarships");
  const [search, setSearch] = useState("");
  const [overlayPhase, setOverlayPhase] = useState<number | null>(null);
  const [isMatchLoading, setIsMatchLoading] = useState(false);
  const overlayTimerRef = useRef<number | null>(null);

  const isProfileComplete = !!(profile?.fullName?.trim());
  const hasMatches = Object.keys(aiMatches).length > 0;

  const strongMatchCount = useMemo(
    () => displayScholarships.filter((s) => (aiMatches[s.id] || 0) >= 70).length,
    [displayScholarships, aiMatches],
  );
  const plannerScholarshipIds = useMemo(
    () => new Set(plannerItems.map((item) => item.scholarshipId)),
    [plannerItems],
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
      return true;
    });

    if (hasMatches) {
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    }
    return result;
  }, [
    displayScholarships,
    search,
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
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, aiMatches, hasMatches, displayPrograms]);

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
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, aiMatches, hasMatches, displayCompetitions]);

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
      return true;
    });
    if (hasMatches)
      result = [...result].sort((a, b) => (aiMatches[b.id] || 0) - (aiMatches[a.id] || 0));
    return result;
  }, [search, aiMatches, hasMatches, displayFellowships]);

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
    <div className="min-w-0 space-y-4 pb-8">
      {isMatchLoading && overlayPhase !== null && <PremiumAiOverlay variant="match" />}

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
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-dim)]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, country, or field…"
            className="h-11 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] py-2.5 pl-9 pr-10 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-dim)] focus:border-[var(--accent)]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-dim)] hover:text-[var(--text-secondary)]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {search && totalSearchCount !== null && (
          <p className="pl-1 text-xs text-[var(--text-secondary)]">
            Showing{" "}
            <span className="font-semibold text-[var(--text-primary)]">{totalSearchCount}</span> result
            {totalSearchCount !== 1 ? "s" : ""} across all categories
          </p>
        )}
      </div>

      {/* ── Tabs ── */}
      <div className="border-b border-[var(--border)]">
        <div className="no-scrollbar -mx-1 flex overflow-x-auto px-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "relative whitespace-nowrap px-3 py-2.5 text-xs font-medium transition-all duration-150 sm:px-4 sm:text-sm",
                activeTab === tab.id
                  ? "text-[var(--text-primary)] after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-[var(--accent)]"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
              )}
            >
              {tab.label}
              <span
                className={cn(
                  "ml-1.5 rounded-full border px-1.5 py-0.5 text-[10px]",
                  activeTab === tab.id
                    ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent-bright)]"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]",
                )}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Content ── */}
      <>
          {activeTab === "scholarships" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {isMatchLoading
                ? new Array(6).fill(0).map((_, index) => <DiscoverSkeletonCard key={`discover-skeleton-${index}`} />)
                : filteredScholarships.map((s) => (
                    <ScholarshipCard
                      key={s.id}
                      scholarship={s}
                      match={aiMatches[s.id]}
                      hasMatches={hasMatches}
                      isAdded={plannerScholarshipIds.has(s.id)}
                      onAdd={() => addScholarshipToPlanner(s.id)}
                      officialUrl={s.officialUrl}
                    />
                  ))}
              {filteredScholarships.length === 0 && (
                <p className="col-span-full py-12 text-center text-sm text-[var(--text-secondary)]">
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
    <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-5">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="space-y-1.5 md:flex-1">
          <h1 className="text-2xl font-semibold text-[var(--text-primary)] sm:text-[28px]">
            {hasMatches
              ? `PathFinder found ${strongMatchCount} strong match${strongMatchCount !== 1 ? "es" : ""} for you`
              : isProfileComplete
                ? "Let AI find your best opportunities"
                : "Discover Scholarships, Programs & More"}
          </h1>

          {isProfileComplete ? (
            <p className="text-sm text-[var(--text-secondary)]">
              Based on your profile
              {fieldLabel ? (
                <>
                  {" — "}
                  <span className="font-medium text-[var(--text-primary)]">{fieldLabel}</span>
                </>
              ) : null}
              {profile.gpa ? (
                <>
                  {", GPA "}
                  <span className="font-medium text-[var(--text-primary)]">{profile.gpa}</span>
                </>
              ) : null}
              {testLabel ? (
                <>
                  {", "}
                  <span className="font-medium text-[var(--text-primary)]">{testLabel}</span>
                </>
              ) : null}
              {countryLabel ? (
                <>
                  {", "}
                  <span className="font-medium text-[var(--text-primary)]">{countryLabel}</span>
                </>
              ) : null}
            </p>
          ) : (
            <p className="text-sm text-[var(--text-secondary)]">
              <Link
                href="/profile"
                className="font-medium text-[var(--accent-bright)] underline-offset-2 hover:underline"
              >
                Complete your profile
              </Link>{" "}
              to get personalized AI matches.
            </p>
          )}

          {hasMatches && lastAiMatchAt != null && (
            <p className="text-xs text-[var(--text-dim)]">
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
          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[var(--accent)] px-4 py-3 text-sm font-semibold text-white transition-all duration-150 hover:scale-[1.01] hover:bg-[var(--accent-bright)] active:scale-[0.98] sm:px-7 md:w-auto"
        >
          {isRunning ? (
            <LoadingDots className="min-h-4" />
          ) : (
            <>
              <Sparkles className="h-4 w-4" />
              {hasMatches ? "Re-analyze My Matches" : "Analyze My Matches"}
            </>
          )}
        </button>
      </div>
    </div>
  );
}

// ─── Urgency ribbon ───────────────────────────────────────────────────────────

function UrgencyRibbon({ days }: { days: number }) {
  if (days < 0 || days >= 30) return null;
  return (
    <span className="absolute right-3 top-3 z-10 rounded-full border border-[var(--red)]/40 bg-[rgba(248,113,113,0.12)] px-2.5 py-1 text-[11px] font-medium text-[var(--red)]">
      ⚡ {days} days left
    </span>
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
        <span className="mr-1 inline-block h-1.5 w-1.5 rounded-full bg-current" />
        {match}% match
      </span>
    );
  }
  if (!hasMatches) return null;
  return null;
}

// ─── Scholarship Card ─────────────────────────────────────────────────────────

function ScholarshipCard({
  scholarship,
  match,
  hasMatches,
  isAdded,
  onAdd,
  officialUrl,
}: {
  scholarship: Scholarship;
  match?: number;
  hasMatches: boolean;
  isAdded: boolean;
  onAdd: () => void;
  officialUrl?: string;
}) {
  const days = daysUntil(scholarship.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, scholarship.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[var(--border-bright)]">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {scholarship.name}
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {scholarship.flag} {scholarship.country}
        </p>
        <p className="mt-2 text-sm font-medium text-[var(--text-primary)]">{scholarship.funding}</p>
        <p className={cn("mt-1 text-xs", deadlineCls)}>{deadlineLabel}</p>

        <div className="mt-3 flex flex-wrap gap-1">
          {scholarship.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
            >
              {tag}
            </span>
          ))}
        </div>

        <div className="mt-auto flex gap-2 pt-4">
          <Button
            onClick={onAdd}
            disabled={isAdded}
            className="flex-1 text-xs"
            variant={isAdded ? "outline" : "default"}
          >
            {isAdded ? (
              <>
                <Check className="mr-1 h-3.5 w-3.5" />
                Added to Planner
              </>
            ) : (
              <>
                <Plus className="mr-1 h-3.5 w-3.5" />
                Add to Planner
              </>
            )}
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
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[var(--border-bright)]">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {program.name}
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {program.flag} {program.country}
        </p>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-[var(--text-secondary)]">
          <span>⏱ {program.duration}</span>
          <span>📚 {program.field}</span>
        </div>
        <p className="mt-1 text-sm font-medium text-[var(--accent-bright)]">{program.funding}</p>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {program.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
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
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[var(--border-bright)]">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {competition.name}
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {competition.flag} {competition.scope}
        </p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">📚 {competition.field}</p>
        <div className="mt-1 flex items-center gap-1.5">
          <Trophy className="h-3.5 w-3.5 text-amber-500" />
          <span className="text-sm font-semibold text-[var(--yellow)]">{competition.prize}</span>
        </div>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {competition.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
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
    <div className="relative flex flex-col overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)] transition-all duration-200 hover:-translate-y-[1px] hover:border-[var(--border-bright)]">
      <UrgencyRibbon days={days} />

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 text-[15px] font-semibold leading-snug text-[var(--text-primary)]">
          {fellowship.name}
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          {fellowship.flag} {fellowship.country}
        </p>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">🎯 {fellowship.focus}</p>
        <p className="mt-1 text-sm font-medium text-[var(--accent-bright)]">{fellowship.funding}</p>
        <p className={cn("mt-1.5 text-xs", deadlineCls)}>{deadlineLabel}</p>
        <div className="mt-3 flex flex-wrap gap-1">
          {fellowship.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-0.5 text-[11px] text-[var(--text-secondary)]"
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
        <h2 className="text-lg font-semibold text-zinc-900">Complete your profile for better AI matching</h2>
        <p className="mt-2 text-sm text-zinc-500">
          PathFinder needs to know your background before it can find your best opportunities.
        </p>
        <Button onClick={onGoToProfile} className="mt-4 gap-1.5">
          Complete Profile <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <p className="text-center text-xs text-zinc-400">All opportunities are available below.</p>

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
