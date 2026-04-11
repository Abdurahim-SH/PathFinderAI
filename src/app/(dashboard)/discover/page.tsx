"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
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

// ─── Static data ──────────────────────────────────────────────────────────────

const ALT_MATCHES: Record<string, number> = {
  flex: 45,
  "silk-road-summer": 75,
  "auca-summer": 80,
  "global-ugrad": 82,
  "yes-program": 55,
  "hult-prize": 88,
  "un-sdg": 72,
  enactus: 85,
  "google-solution": 65,
  "national-bpc-uz": 91,
  muskie: 78,
  "obama-foundation": 63,
  "atlas-corps": 70,
  susi: 68,
};

const AI_INSIGHTS: Record<string, string> = {
  chevening:
    "Your Business background matches Chevening's leadership focus. Missing: IELTS score.",
  "erasmus-mundus":
    "Erasmus values interdisciplinary thinking — your profile fits. Strong nationality eligibility.",
  daad: "Strong GPA advantage. Consider adding a German language test for priority placement.",
  holland:
    "Non-EU students preferred — you qualify. Business/Marketing aligns with available tracks.",
  eyuf: "Excellent match — Uzbek citizen + Business degree is exactly EYUF's core target profile.",
  "jean-monnet":
    "EU policy focus aligns with your European ambitions. Add policy-related experience.",
  gks: "Korea welcomes diverse fields. Leadership activities will strengthen your GKS application.",
  fulbright:
    "High-competition award. Strong GPA is key — focus your essay on US–Uzbek exchange value.",
};

type TabId = "scholarships" | "programs" | "competitions" | "fellowships";
const AUTO_RUN_KEY = "pathfinder.autorunMatch";

const FALLBACK_SCHOLARSHIPS: Scholarship[] = [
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
  },
];

type OpportunityMeta = {
  provider?: string;
  officialUrl?: string;
  applicationCycle?: string;
  missing?: string[];
};

type LocalToast = {
  id: string;
  title: string;
  tone: "success" | "error" | "info";
};

type AiOpportunity = {
  id?: string;
  title?: string;
  provider?: string;
  official_url?: string;
  country?: string;
  degree_level?: string[];
  amount_text?: string;
  deadline_raw?: string;
  match_score?: number;
  match_reason?: string;
  missing?: string[];
  tags?: string[];
};

function normalizeName(value: string) {
  return value.trim().toLowerCase().replace(/\s+/g, " ");
}

function fallbackIdFromName(name: string) {
  return normalizeName(name).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "ai-opportunity";
}

function toDeadlineDdMmYyyy(value?: string): string {
  if (!value) return "31.12.2026";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "31.12.2026";
  const day = String(parsed.getDate()).padStart(2, "0");
  const month = String(parsed.getMonth() + 1).padStart(2, "0");
  const year = String(parsed.getFullYear());
  return `${day}.${month}.${year}`;
}

const OPPORTUNITY_META: Record<string, OpportunityMeta> = {
  chevening: {
    provider: "UK Government",
    officialUrl: "https://www.chevening.org/scholarships/",
    applicationCycle: "2026-27 Cycle",
    missing: ["IELTS score", "Recommendation letter"],
  },
  "erasmus-mundus": {
    provider: "European Commission",
    officialUrl: "https://www.eacea.ec.europa.eu/scholarships/emjmd-catalogue_en",
    applicationCycle: "2026-27 Cycle",
    missing: ["Program-specific SOP"],
  },
  daad: {
    provider: "DAAD",
    officialUrl: "https://www.daad.de/en/study-and-research-in-germany/scholarships/",
    applicationCycle: "2026-27 Cycle",
    missing: ["German language certificate"],
  },
  holland: {
    provider: "Nuffic",
    officialUrl: "https://www.studyinnl.org/finances/holland-scholarship",
    applicationCycle: "2026-27 Cycle",
    missing: ["University admission letter"],
  },
  eyuf: {
    provider: "El-Yurt Umidi Foundation",
    officialUrl: "https://eyuf.uz/",
    applicationCycle: "2026-27 Cycle",
    missing: ["Official transcript", "Motivation letter"],
  },
  "jean-monnet": {
    provider: "EU Delegation",
    officialUrl: "https://www.ab.gov.tr/jean-monnet-scholarship-programme_51924_en.html",
    applicationCycle: "2026-27 Cycle",
    missing: ["Policy-focused essay"],
  },
  gks: {
    provider: "NIIED",
    officialUrl: "https://www.studyinkorea.go.kr/",
    applicationCycle: "2026-27 Cycle",
    missing: ["Korean embassy document verification"],
  },
  fulbright: {
    provider: "Fulbright Commission",
    officialUrl: "https://foreign.fulbrightonline.org/",
    applicationCycle: "2026-27 Cycle",
    missing: ["Stronger leadership impact metrics"],
  },
  flex: { provider: "American Councils", officialUrl: "https://www.discoverflex.org/" },
  "silk-road-summer": {
    provider: "Silk Road International University",
    officialUrl: "https://www.univ-silkroad.uz/",
  },
  "auca-summer": { provider: "AUCA", officialUrl: "https://auca.kg/en/" },
  "global-ugrad": {
    provider: "U.S. Department of State",
    officialUrl: "https://www.worldlearning.org/program/global-undergraduate-exchange-program-global-ugrad/",
  },
  "yes-program": { provider: "YES Program", officialUrl: "https://www.yesprograms.org/" },
  "hult-prize": { provider: "Hult Prize Foundation", officialUrl: "https://www.hultprize.org/" },
  "un-sdg": { provider: "United Nations", officialUrl: "https://www.un.org/sustainabledevelopment/" },
  enactus: { provider: "Enactus", officialUrl: "https://enactus.org/worldcup/" },
  "google-solution": {
    provider: "Google Developers",
    officialUrl: "https://developers.google.com/community/gdsc-solution-challenge",
  },
  "national-bpc-uz": { provider: "National Startup Ecosystem", officialUrl: "https://it-park.uz/" },
  muskie: {
    provider: "U.S. Department of State",
    officialUrl: "https://exchanges.state.gov/non-us/program/edmund-s-muskie-professional-fellowship-program",
  },
  "obama-foundation": {
    provider: "Obama Foundation",
    officialUrl: "https://www.obama.org/programs/leaders/",
  },
  "atlas-corps": { provider: "Atlas Corps", officialUrl: "https://atlascorps.org/" },
  susi: {
    provider: "U.S. Department of State",
    officialUrl: "https://exchanges.state.gov/non-us/program/study-us-institutes-student-leaders-susi",
  },
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function matchBadgeCls(n: number) {
  if (n >= 80) return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  if (n >= 60) return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  return "bg-zinc-100 text-zinc-500 ring-1 ring-zinc-200";
}

function getOpportunityMeta(id: string): OpportunityMeta {
  return OPPORTUNITY_META[id] || {};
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

// ─── Page ────────────────────────────────────────────────────────────────────

export default function DiscoverPage() {
  const router = useRouter();
  const { addScholarshipToPlanner, profile } = useApp();
  const hasAutoRunRef = useRef(false);

  const [activeTab, setActiveTab] = useState<TabId>("scholarships");
  const [search, setSearch] = useState("");
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [selectedDegrees, setSelectedDegrees] = useState<string[]>(["All"]);
  const [fundingFilter, setFundingFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [showOnlyMatches, setShowOnlyMatches] = useState(false);
  const [overlayPhase, setOverlayPhase] = useState<number | null>(null);
  const [altMatches, setAltMatches] = useState<Record<string, number>>({});
  const [toastQueue, setToastQueue] = useState<LocalToast[]>([]);
  const [scholarshipList, setScholarshipList] = useState<Scholarship[]>(FALLBACK_SCHOLARSHIPS);
  const [scholarshipMatches, setScholarshipMatches] = useState<Record<string, number>>({});
  const [aiInsights, setAiInsights] = useState<Record<string, string>>({});
  const [aiMissingById, setAiMissingById] = useState<Record<string, string[]>>({});

  const isProfileComplete = !!(profile?.fullName?.trim());
  const hasMatches = Object.keys(scholarshipMatches).length > 0;
  const hasAltMatches = Object.keys(altMatches).length > 0;
  const hasAnyMatches = hasMatches || hasAltMatches;

  const strongMatchCount = useMemo(
    () => scholarshipList.filter((s) => (scholarshipMatches[s.id] || 0) >= 70).length,
    [scholarshipList, scholarshipMatches],
  );

  const pushLocalToast = useCallback((title: string, tone: LocalToast["tone"]) => {
    const id = Math.random().toString(36).slice(2, 10);
    setToastQueue((prev) => [...prev, { id, title, tone }]);
    window.setTimeout(() => {
      setToastQueue((prev) => prev.filter((entry) => entry.id !== id));
    }, 3200);
  }, []);

  const onRunAiMatch = useCallback(async () => {
    setOverlayPhase(0);
    try {
      const rawProfile = window.localStorage.getItem("pathfinder.profile");
      if (!rawProfile) {
        setOverlayPhase(null);
        pushLocalToast("Complete your profile first", "info");
        router.push("/profile");
        return;
      }

      const parsedProfile = JSON.parse(rawProfile) as Profile;
      const response = await fetch("/api/ai/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ profile: parsedProfile }),
      });
      if (!response.ok) {
        throw new Error(`Match API failed with status ${response.status}`);
      }

      const payload = (await response.json()) as { opportunities?: AiOpportunity[] };
      const opportunities = Array.isArray(payload.opportunities) ? payload.opportunities : [];

      const merged = [...FALLBACK_SCHOLARSHIPS];
      const mergedMatches: Record<string, number> = {};
      const mergedInsights: Record<string, string> = {};
      const mergedMissing: Record<string, string[]> = {};

      for (const opportunity of opportunities) {
        const title = opportunity.title?.trim();
        if (!title) continue;
        const existingIdx = merged.findIndex(
          (item) => normalizeName(item.name) === normalizeName(title),
        );
        const targetId =
          existingIdx >= 0
            ? merged[existingIdx].id
            : opportunity.id?.trim() || fallbackIdFromName(title);

        if (existingIdx >= 0) {
          const existing = merged[existingIdx];
          merged[existingIdx] = {
            ...existing,
            country: opportunity.country?.trim() || existing.country,
            funding: opportunity.amount_text?.trim() || existing.funding,
            deadline: toDeadlineDdMmYyyy(opportunity.deadline_raw) || existing.deadline,
            degree: opportunity.degree_level?.length
              ? opportunity.degree_level.join("/")
              : existing.degree,
            tags:
              opportunity.tags && opportunity.tags.length > 0
                ? opportunity.tags
                : existing.tags,
          };
        } else {
          merged.push({
            id: targetId,
            name: title,
            country: opportunity.country?.trim() || "Global",
            flag: "🌍",
            funding: opportunity.amount_text?.trim() || "Funding details on official site",
            deadline: toDeadlineDdMmYyyy(opportunity.deadline_raw),
            degree: opportunity.degree_level?.length
              ? opportunity.degree_level.join("/")
              : "All",
            tags: opportunity.tags && opportunity.tags.length > 0 ? opportunity.tags : ["AI match"],
            fieldHints: ["Any field"],
            languageHints: ["Check official requirements"],
          });
        }

        if (typeof opportunity.match_score === "number") {
          mergedMatches[targetId] = opportunity.match_score;
        }
        if (opportunity.match_reason?.trim()) {
          mergedInsights[targetId] = opportunity.match_reason.trim();
        }
        if (Array.isArray(opportunity.missing) && opportunity.missing.length > 0) {
          mergedMissing[targetId] = opportunity.missing;
        }
      }

      merged.sort((a, b) => (mergedMatches[b.id] || 0) - (mergedMatches[a.id] || 0));
      setScholarshipList(merged);
      setScholarshipMatches(mergedMatches);
      setAiInsights(mergedInsights);
      setAiMissingById(mergedMissing);
      setAltMatches(ALT_MATCHES);
      pushLocalToast("AI found your best matches", "success");
    } catch (error) {
      console.error("[AI] discover match flow failed", error);
      setScholarshipList(FALLBACK_SCHOLARSHIPS);
      setScholarshipMatches({});
      setAiInsights({});
      setAiMissingById({});
      pushLocalToast("AI match failed. Showing all opportunities.", "error");
    } finally {
      setOverlayPhase(null);
    }
  }, [pushLocalToast, router]);

  useEffect(() => {
    if (hasAutoRunRef.current || !isProfileComplete || hasMatches) return;
    const shouldAutoRun = window.localStorage.getItem(AUTO_RUN_KEY);
    if (shouldAutoRun !== "1") return;
    hasAutoRunRef.current = true;
    window.localStorage.removeItem(AUTO_RUN_KEY);
    const timer = setTimeout(() => onRunAiMatch(), 0);
    return () => clearTimeout(timer);
  }, [hasMatches, isProfileComplete, onRunAiMatch]);

  // ── Filtered lists ────────────────────────────────────────────────────────

  const filteredScholarships = useMemo(() => {
    let result = scholarshipList.filter((s) => {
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
      if (selectedDegrees.length > 0 && selectedDegrees[0] !== "All") {
        const ok = selectedDegrees.some((d) =>
          s.degree.toLowerCase().includes(d.toLowerCase()),
        );
        if (!ok) return false;
      }
      if (fundingFilter === "Full Funding" && !s.funding.toLowerCase().includes("full"))
        return false;
      if (fundingFilter === "Partial" && !s.funding.toLowerCase().includes("partial"))
        return false;
      if (fundingFilter === "Prize" && !s.funding.toLowerCase().includes("prize"))
        return false;
      if (showOnlyMatches && !scholarshipMatches[s.id]) return false;
      return true;
    });

    if (hasMatches) {
      result = [...result].sort(
        (a, b) => (scholarshipMatches[b.id] || 0) - (scholarshipMatches[a.id] || 0),
      );
    }
    return result;
  }, [
    scholarshipList,
    search,
    selectedCountries,
    statusFilter,
    selectedDegrees,
    fundingFilter,
    showOnlyMatches,
    scholarshipMatches,
    hasMatches,
  ]);

  const filteredPrograms = useMemo(() => {
    let result = programs.filter((p) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !p.name.toLowerCase().includes(q) &&
          !p.country.toLowerCase().includes(q) &&
          !p.field.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !altMatches[p.id]) return false;
      return true;
    });
    if (hasAltMatches)
      result = [...result].sort((a, b) => (altMatches[b.id] || 0) - (altMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, altMatches, hasAltMatches]);

  const filteredCompetitions = useMemo(() => {
    let result = competitions.filter((c) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !c.name.toLowerCase().includes(q) &&
          !c.scope.toLowerCase().includes(q) &&
          !c.field.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !altMatches[c.id]) return false;
      return true;
    });
    if (hasAltMatches)
      result = [...result].sort((a, b) => (altMatches[b.id] || 0) - (altMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, altMatches, hasAltMatches]);

  const filteredFellowships = useMemo(() => {
    let result = fellowships.filter((f) => {
      if (search) {
        const q = search.toLowerCase();
        if (
          !f.name.toLowerCase().includes(q) &&
          !f.country.toLowerCase().includes(q) &&
          !f.focus.toLowerCase().includes(q)
        )
          return false;
      }
      if (showOnlyMatches && !altMatches[f.id]) return false;
      return true;
    });
    if (hasAltMatches)
      result = [...result].sort((a, b) => (altMatches[b.id] || 0) - (altMatches[a.id] || 0));
    return result;
  }, [search, showOnlyMatches, altMatches, hasAltMatches]);

  const totalSearchCount = search
    ? filteredScholarships.length +
      filteredPrograms.length +
      filteredCompetitions.length +
      filteredFellowships.length
    : null;
  const searchCategoryCount = [
    filteredScholarships.length,
    filteredPrograms.length,
    filteredCompetitions.length,
    filteredFellowships.length,
  ].filter((count) => count > 0).length;
  const isSearchMode = search.trim().length > 0;

  const tabs: { id: TabId; label: string; count: number }[] = [
    { id: "scholarships", label: "Scholarships", count: filteredScholarships.length },
    { id: "programs", label: "Programs", count: filteredPrograms.length },
    { id: "competitions", label: "Competitions", count: filteredCompetitions.length },
    { id: "fellowships", label: "Fellowships", count: filteredFellowships.length },
  ];

  return (
    <div className="space-y-4 pb-8">
      {overlayPhase !== null && <AiOverlay phase={overlayPhase} />}
      {toastQueue.length > 0 && (
        <div className="fixed right-4 top-20 z-[70] space-y-2">
          {toastQueue.map((toast) => (
            <div
              key={toast.id}
              className={cn(
                "w-72 rounded-xl border px-4 py-3 shadow-lg backdrop-blur",
                toast.tone === "success" && "border-emerald-300 bg-emerald-50",
                toast.tone === "error" && "border-red-300 bg-red-50",
                toast.tone === "info" && "border-zinc-300 bg-white",
              )}
            >
              <p className="text-sm font-semibold text-zinc-900">{toast.title}</p>
            </div>
          ))}
        </div>
      )}

      <MatchBanner
        isProfileComplete={isProfileComplete}
        hasMatches={hasMatches}
        strongMatchCount={strongMatchCount}
        profile={profile}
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

      {!isSearchMode && (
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
      )}

      {/* ── Filters (scholarships only) ── */}
      {!isSearchMode && activeTab === "scholarships" && (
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
          hasAnyMatches={hasAnyMatches}
        />
      )}

      {/* ── Content ── */}
      {isSearchMode ? (
        <div className="space-y-6">
          <p className="text-sm text-zinc-600">
            Found <span className="font-semibold text-zinc-900">{totalSearchCount || 0}</span> results across{" "}
            <span className="font-semibold text-zinc-900">{searchCategoryCount}</span> categories
          </p>

          {filteredScholarships.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-700">Scholarships</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredScholarships.map((s) => (
                  <ScholarshipCard
                    key={s.id}
                    scholarship={s}
                    match={scholarshipMatches[s.id]}
                    hasMatches={hasMatches}
                    onAdd={() => addScholarshipToPlanner(s.id)}
                    categoryLabel="Scholarship"
                    meta={getOpportunityMeta(s.id)}
                    insightOverride={aiInsights[s.id]}
                    missingOverride={aiMissingById[s.id]}
                  />
                ))}
              </div>
            </section>
          )}

          {filteredPrograms.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-700">Programs</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredPrograms.map((p) => (
                  <ProgramCard
                    key={p.id}
                    program={p}
                    match={altMatches[p.id]}
                    hasMatches={hasAltMatches}
                    categoryLabel="Program"
                    meta={getOpportunityMeta(p.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {filteredCompetitions.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-700">Competitions</h2>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {filteredCompetitions.map((c) => (
                  <CompetitionCard
                    key={c.id}
                    competition={c}
                    match={altMatches[c.id]}
                    hasMatches={hasAltMatches}
                    categoryLabel="Competition"
                    meta={getOpportunityMeta(c.id)}
                  />
                ))}
              </div>
            </section>
          )}

          {filteredFellowships.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-sm font-semibold text-zinc-700">Fellowships</h2>
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredFellowships.map((f) => (
                  <FellowshipCard
                    key={f.id}
                    fellowship={f}
                    match={altMatches[f.id]}
                    hasMatches={hasAltMatches}
                    categoryLabel="Fellowship"
                    meta={getOpportunityMeta(f.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <>
          {activeTab === "scholarships" && (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {filteredScholarships.map((s) => (
                <ScholarshipCard
                  key={s.id}
                  scholarship={s}
                    match={scholarshipMatches[s.id]}
                  hasMatches={hasMatches}
                  onAdd={() => addScholarshipToPlanner(s.id)}
                  meta={getOpportunityMeta(s.id)}
                  insightOverride={aiInsights[s.id]}
                  missingOverride={aiMissingById[s.id]}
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
                  match={altMatches[p.id]}
                  hasMatches={hasAltMatches}
                  meta={getOpportunityMeta(p.id)}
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
                  match={altMatches[c.id]}
                  hasMatches={hasAltMatches}
                  meta={getOpportunityMeta(c.id)}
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
                  match={altMatches[f.id]}
                  hasMatches={hasAltMatches}
                  meta={getOpportunityMeta(f.id)}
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

function AiOverlay({ phase }: { phase: number }) {
  const messages = [
    "Reading your profile…",
    "Scanning 22 opportunities across 4 categories…",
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
  onRunMatch,
}: {
  isProfileComplete: boolean;
  hasMatches: boolean;
  strongMatchCount: number;
  profile: Profile;
  onRunMatch: () => void;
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

          {hasMatches && (
            <p className="text-xs text-zinc-400">Last analyzed: just now</p>
          )}
        </div>

        {/* CTA button — full width mobile, auto on desktop */}
        <button
          type="button"
          onClick={onRunMatch}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-7 py-3 text-sm font-semibold text-white shadow-md shadow-indigo-200/60 transition hover:bg-indigo-700 hover:shadow-lg hover:shadow-indigo-200 active:scale-[0.98] md:w-auto"
        >
          <Sparkles className="h-4 w-4" />
          {hasMatches ? "Re-analyze My Matches" : "Analyze My Matches"}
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

  const toggleMulti = (value: string, current: string[], setter: (v: string[]) => void) => {
    if (value === "All") {
      setter([]);
      return;
    }
    setter(
      current.includes(value)
        ? current.filter((entry) => entry !== value)
        : [...current, value],
    );
  };

  return (
    <div className="space-y-3 rounded-xl border border-zinc-200 bg-white px-3 py-3 shadow-sm">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-medium text-zinc-700">Country:</span>
        {["All", "UK", "Germany", "Netherlands", "USA", "South Korea", "EU", "Uzbekistan", "Any"].map((country) => (
          <button
            key={country}
            type="button"
            onClick={() => toggleMulti(country, selectedCountries, setSelectedCountries)}
            className={chipCls(
              country === "All" ? selectedCountries.length === 0 : selectedCountries.includes(country),
            )}
          >
            {country}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="min-w-[170px]">
          <label className="mb-1 block text-xs font-medium text-zinc-600">Degree</label>
          <select
            value={selectedDegrees[0] || "All"}
            onChange={(e) => setSelectedDegrees([e.target.value])}
            className="h-9 w-full rounded-md border border-zinc-200 bg-white px-2.5 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {["All", "Bachelor", "Masters", "PhD", "Fellowship", "Short Program"].map((degree) => (
              <option key={degree} value={degree}>
                {degree}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[150px]">
          <label className="mb-1 block text-xs font-medium text-zinc-600">Status</label>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 w-full rounded-md border border-zinc-200 bg-white px-2.5 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {["All", "Open", "Closing Soon"].map((status) => (
              <option key={status} value={status}>
                {status}
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[170px]">
          <label className="mb-1 block text-xs font-medium text-zinc-600">Funding</label>
          <select
            value={fundingFilter}
            onChange={(e) => setFundingFilter(e.target.value)}
            className="h-9 w-full rounded-md border border-zinc-200 bg-white px-2.5 text-sm text-zinc-700 outline-none focus:ring-2 focus:ring-indigo-200"
          >
            {["All", "Full Funding", "Partial", "Prize"].map((funding) => (
              <option key={funding} value={funding}>
                {funding}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto">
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
      </div>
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
  meta,
  categoryLabel,
  insightOverride,
  missingOverride,
}: {
  scholarship: Scholarship;
  match?: number;
  hasMatches: boolean;
  onAdd: () => void;
  meta?: OpportunityMeta;
  categoryLabel?: string;
  insightOverride?: string;
  missingOverride?: string[];
}) {
  const days = daysUntil(scholarship.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, scholarship.deadline);
  const insight = match !== undefined ? insightOverride || AI_INSIGHTS[scholarship.id] : null;
  const missing = hasMatches ? missingOverride || meta?.missing || [] : [];

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />
      {categoryLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
          {categoryLabel}
        </span>
      ) : null}

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 pt-6 text-[15px] font-semibold leading-snug text-zinc-900">
          {scholarship.name}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">{meta?.provider || "Official provider"}</p>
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
          {meta?.applicationCycle ? (
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-500">
              {meta.applicationCycle}
            </span>
          ) : null}
        </div>

        {insight && (
          <div
            className="mt-3 flex gap-1.5 rounded-lg border-l-[3px] border-indigo-400 px-3 py-2 text-xs text-indigo-800"
            style={{ backgroundColor: "#F0EEFF" }}
          >
            <Sparkles className="mt-px h-3 w-3 shrink-0 text-violet-500" />
            <span>
              <span className="font-semibold">AI:</span> {insight}
            </span>
          </div>
        )}
        {missing.length > 0 && (
          <div className="mt-2">
            <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-[11px] font-medium text-red-600 ring-1 ring-red-200">
              Missing: {missing.join(" · ")}
            </span>
          </div>
        )}

        <a
          href={meta?.officialUrl || "#"}
          target="_blank"
          rel="noreferrer"
          className="mt-3 text-xs font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          Visit Official Site →
        </a>
        <div className="mt-auto flex gap-2 pt-4">
          <Button onClick={onAdd} className="flex-1 text-xs">
            <Plus className="mr-1 h-3.5 w-3.5" />
            Add to Planner
          </Button>
          <Button variant="outline" className="flex-1 text-xs">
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
  meta,
  categoryLabel,
}: {
  program: Program;
  match?: number;
  hasMatches: boolean;
  meta?: OpportunityMeta;
  categoryLabel?: string;
}) {
  const days = daysUntil(program.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, program.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />
      {categoryLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
          {categoryLabel}
        </span>
      ) : null}

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 pt-6 text-[15px] font-semibold leading-snug text-zinc-900">
          {program.name}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">{meta?.provider || "Official provider"}</p>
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
          {meta?.applicationCycle ? (
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-500">
              {meta.applicationCycle}
            </span>
          ) : null}
        </div>
        <a
          href={meta?.officialUrl || "#"}
          target="_blank"
          rel="noreferrer"
          className="mt-3 text-xs font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          Visit Official Site →
        </a>
        <div className="mt-auto pt-4">
          <Button variant="outline" className="w-full text-xs">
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
  meta,
  categoryLabel,
}: {
  competition: Competition;
  match?: number;
  hasMatches: boolean;
  meta?: OpportunityMeta;
  categoryLabel?: string;
}) {
  const days = daysUntil(competition.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, competition.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />
      {categoryLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
          {categoryLabel}
        </span>
      ) : null}

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 pt-6 text-[15px] font-semibold leading-snug text-zinc-900">
          {competition.name}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">{meta?.provider || "Official provider"}</p>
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
          {meta?.applicationCycle ? (
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-500">
              {meta.applicationCycle}
            </span>
          ) : null}
        </div>
        <a
          href={meta?.officialUrl || "#"}
          target="_blank"
          rel="noreferrer"
          className="mt-3 text-xs font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          Visit Official Site →
        </a>
        <div className="mt-auto pt-4">
          <Button variant="outline" className="w-full text-xs">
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
  meta,
  categoryLabel,
}: {
  fellowship: Fellowship;
  match?: number;
  hasMatches: boolean;
  meta?: OpportunityMeta;
  categoryLabel?: string;
}) {
  const days = daysUntil(fellowship.deadline);
  const { label: deadlineLabel, cls: deadlineCls } = smartDeadline(days, fellowship.deadline);

  return (
    <div className="relative flex flex-col overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-zinc-200/60 transition hover:shadow-md hover:ring-zinc-300">
      <UrgencyRibbon days={days} />
      {categoryLabel ? (
        <span className="absolute left-3 top-3 rounded-full bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 ring-1 ring-indigo-200">
          {categoryLabel}
        </span>
      ) : null}

      <div className="absolute right-3 top-3">
        <MatchBadge match={match} hasMatches={hasMatches} />
      </div>

      <div className="flex flex-1 flex-col p-4">
        <h3 className="pr-20 pt-6 text-[15px] font-semibold leading-snug text-zinc-900">
          {fellowship.name}
        </h3>
        <p className="mt-0.5 text-xs text-zinc-400">{meta?.provider || "Official provider"}</p>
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
          {meta?.applicationCycle ? (
            <span className="rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[11px] text-zinc-500">
              {meta.applicationCycle}
            </span>
          ) : null}
        </div>
        <a
          href={meta?.officialUrl || "#"}
          target="_blank"
          rel="noreferrer"
          className="mt-3 text-xs font-medium text-indigo-600 underline-offset-2 hover:underline"
        >
          Visit Official Site →
        </a>
        <div className="mt-auto pt-4">
          <Button variant="outline" className="w-full text-xs">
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
        All opportunities — complete your profile to unlock personalized match scores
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
