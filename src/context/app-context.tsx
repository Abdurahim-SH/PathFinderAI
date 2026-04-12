"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  competitions,
  emptyProfile,
  fellowships,
  programs,
  scholarships,
  starterPlannerItems,
} from "@/lib/data";
import {
  EssayReviewResult,
  PlannerScholarship,
  PlannerTask,
  Priority,
  Profile,
  Scholarship,
  TaskColumn,
} from "@/lib/types";
import { buildProfileForAi, calcReadinessScore, daysUntil } from "@/lib/utils";

type Toast = { id: string; title: string; description?: string; tone?: "success" | "info" };
type AiMatchResponseSnapshot = {
  ok: boolean;
  status: number;
  body: unknown;
};
export type AiMatchOpportunity = {
  id: string;
  title: string;
  provider?: string;
  official_url?: string;
  country?: string;
  category?: string;
  degree_level?: string[];
  funding_type?: string;
  amount_text?: string;
  deadline_raw?: string;
  deadline_iso?: string;
  match_score: number;
  match_reason?: string;
  missing?: string[];
  tags?: string[];
};

type AppContextType = {
  profile: Profile;
  saveProfile: (next: Profile) => void;
  /** Updates profile + localStorage without toast (for autosave from Profile page). */
  syncProfile: (next: Profile) => void;
  /** Timestamp (ms) of last successful AI match run; null if never. */
  lastAiMatchAt: number | null;
  readiness: { score: number; tips: string[] };
  scholarships: Scholarship[];
  plannerItems: PlannerScholarship[];
  selectedPlannerId: string | null;
  setSelectedPlannerId: (id: string | null) => void;
  addScholarshipToPlanner: (id: string) => void;
  removeScholarshipFromPlanner: (id: string) => void;
  addTask: (scholarshipId: string, task: Omit<PlannerTask, "id" | "column">) => void;
  moveTask: (
    scholarshipId: string,
    taskId: string,
    targetColumn: TaskColumn,
  ) => void;
  updateTaskDone: (scholarshipId: string, taskId: string, done: boolean) => void;
  generateAiPlan: (scholarshipId: string) => Promise<void>;
  runAiMatch: () => Promise<boolean>;
  /** Reset AI match state (Discover clears on entry so scores only come from Analyze). */
  clearMatchResults: () => void;
  aiMatches: Record<string, number>;
  aiMatchOpportunities: AiMatchOpportunity[];
  /** Last raw /api/ai/match response payload for debugging in Discover UI. */
  lastAiMatchResponse: AiMatchResponseSnapshot | null;
  aiOperationRunning: boolean;
  toasts: Toast[];
  removeToast: (id: string) => void;
  isPremium: boolean;
  setIsPremium: (value: boolean) => void;
  reviewEssay: (
    text: string,
    scholarshipId: string,
  ) => Promise<{ result?: EssayReviewResult }>;
  lastEssayReview: StoredEssayReview | null;
};

const AppContext = createContext<AppContextType | null>(null);

const LS_PROFILE_KEY = "pathfinder.profile";
const LS_PLANNER_ITEMS_KEY = "pathfinder.plannerItems";
const LS_SELECTED_PLANNER_ID_KEY = "pathfinder.selectedPlannerId";
const LS_AI_MATCHES_KEY = "pathfinder.aiMatches";
const LS_AI_MATCH_AT_KEY = "pathfinder.aiMatchAt";
const LS_AI_MATCH_OPPORTUNITIES_KEY = "pathfinder.aiMatchOpportunities";
const LS_AI_MATCH_RESPONSE_KEY = "pathfinder.aiMatchResponse";
const LS_IS_PREMIUM_KEY = "pathfinder.isPremium";
const LS_ESSAY_REVIEW_RESULT_KEY = "pathfinder.essayReviewResult";

function readProfileFromStorage(): Profile | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(LS_PROFILE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Profile;
  } catch {
    return null;
  }
}

const makeId = () => Math.random().toString(36).slice(2, 10);

const aiGeneratedCheveningTemplate = [
  ["Research Chevening values and write notes", "High"],
  ["Contact 2 professors for recommendation letters", "High"],
  ["Draft personal statement outline", "High"],
  ["Register for IELTS if not done", "High"],
  ["Request official transcripts", "Medium"],
  ["Draft Statement of Purpose v1", "Medium"],
  ["Get feedback on essays from mentor", "Medium"],
  ["Final review and submission", "High"],
] as const;

type AiPlanTask = {
  title?: string;
  priority?: Priority;
  dueDate?: string;
  description?: string;
  column?: TaskColumn;
};

type AiPlanResponse = {
  tasks?: AiPlanTask[];
};

type StoredEssayReview = {
  scholarshipId: string;
  essay: string;
  result: EssayReviewResult;
  updatedAt: number;
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(emptyProfile);
  const [plannerItems, setPlannerItems] =
    useState<PlannerScholarship[]>(starterPlannerItems);
  const [selectedPlannerId, setSelectedPlannerId] = useState<string | null>(
    starterPlannerItems[0]?.scholarshipId ?? null,
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [aiBusyCount, setAiBusyCount] = useState(0);
  const [aiMatches, setAiMatches] = useState<Record<string, number>>({});
  const [aiMatchOpportunities, setAiMatchOpportunities] = useState<AiMatchOpportunity[]>([]);
  const [lastAiMatchAt, setLastAiMatchAt] = useState<number | null>(null);
  const [lastAiMatchResponse, setLastAiMatchResponse] = useState<AiMatchResponseSnapshot | null>(
    null,
  );
  const [isPremium, setIsPremium] = useState(false);
  const [lastEssayReview, setLastEssayReview] = useState<StoredEssayReview | null>(null);
  /** Increments when matches are cleared or a new Analyze run starts; drops stale API responses. */
  const matchRunCounterRef = useRef(0);

  useEffect(() => {
    const raw = window.localStorage.getItem(LS_PROFILE_KEY);
    if (raw) {
      try {
        setProfile(JSON.parse(raw) as Profile);
      } catch {
        // Ignore malformed localStorage payload and keep empty profile.
      }
    }

    const rawPlannerItems = window.localStorage.getItem(LS_PLANNER_ITEMS_KEY);
    if (rawPlannerItems) {
      try {
        const parsed = JSON.parse(rawPlannerItems) as PlannerScholarship[];
        if (Array.isArray(parsed)) setPlannerItems(parsed);
      } catch {
        // Ignore malformed stored planner items.
      }
    }

    const rawSelectedPlannerId = window.localStorage.getItem(LS_SELECTED_PLANNER_ID_KEY);
    if (rawSelectedPlannerId) {
      setSelectedPlannerId(rawSelectedPlannerId);
    }
    const rawMatches = window.localStorage.getItem(LS_AI_MATCHES_KEY);
    if (rawMatches) {
      try {
        const parsed = JSON.parse(rawMatches) as Record<string, unknown>;
        const restored: Record<string, number> = {};
        for (const [id, scoreRaw] of Object.entries(parsed)) {
          const n = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
          if (!Number.isFinite(n)) continue;
          restored[id] = Math.min(100, Math.max(0, Math.round(n)));
        }
        setAiMatches(restored);
      } catch {
        // Ignore malformed stored matches.
      }
    }

    const rawOpportunities = window.localStorage.getItem(LS_AI_MATCH_OPPORTUNITIES_KEY);
    if (rawOpportunities) {
      try {
        const parsed = JSON.parse(rawOpportunities) as unknown;
        if (Array.isArray(parsed)) {
          setAiMatchOpportunities(parsed as AiMatchOpportunity[]);
        }
      } catch {
        // Ignore malformed stored opportunities.
      }
    }

    const rawMatchAt = window.localStorage.getItem(LS_AI_MATCH_AT_KEY);
    if (rawMatchAt) {
      const n = Number(rawMatchAt);
      if (Number.isFinite(n)) setLastAiMatchAt(n);
    }

    const rawResponse = window.localStorage.getItem(LS_AI_MATCH_RESPONSE_KEY);
    if (rawResponse) {
      try {
        const parsed = JSON.parse(rawResponse) as AiMatchResponseSnapshot;
        if (typeof parsed?.ok === "boolean" && typeof parsed?.status === "number") {
          setLastAiMatchResponse(parsed);
        }
      } catch {
        // Ignore malformed stored response.
      }
    }

    const rawIsPremium = window.localStorage.getItem(LS_IS_PREMIUM_KEY);
    if (rawIsPremium != null) {
      setIsPremium(rawIsPremium === "true");
    }

    const rawReview = window.localStorage.getItem(LS_ESSAY_REVIEW_RESULT_KEY);
    if (rawReview) {
      try {
        const parsed = JSON.parse(rawReview) as StoredEssayReview;
        if (
          typeof parsed?.scholarshipId === "string" &&
          typeof parsed?.essay === "string" &&
          typeof parsed?.updatedAt === "number" &&
          parsed?.result &&
          typeof parsed.result === "object"
        ) {
          setLastEssayReview(parsed);
        }
      } catch {
        // Ignore malformed stored essay review payload.
      }
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem(LS_PLANNER_ITEMS_KEY, JSON.stringify(plannerItems));
  }, [plannerItems]);

  useEffect(() => {
    if (selectedPlannerId) {
      window.localStorage.setItem(LS_SELECTED_PLANNER_ID_KEY, selectedPlannerId);
    } else {
      window.localStorage.removeItem(LS_SELECTED_PLANNER_ID_KEY);
    }
  }, [selectedPlannerId]);

  useEffect(() => {
    window.localStorage.setItem(LS_IS_PREMIUM_KEY, String(isPremium));
  }, [isPremium]);

  const syncProfile = useCallback((next: Profile) => {
    setProfile(next);
    window.localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(next));
  }, []);

  const clearStoredMatchResults = useCallback(() => {
    matchRunCounterRef.current += 1;
    setAiMatches({});
    setAiMatchOpportunities([]);
    setLastAiMatchAt(null);
    setLastAiMatchResponse(null);
    window.localStorage.removeItem(LS_AI_MATCHES_KEY);
    window.localStorage.removeItem(LS_AI_MATCH_AT_KEY);
    window.localStorage.removeItem(LS_AI_MATCH_OPPORTUNITIES_KEY);
    window.localStorage.removeItem(LS_AI_MATCH_RESPONSE_KEY);
  }, []);

  const clearMatchResults = clearStoredMatchResults;

  const getProfileForAi = useCallback((): Profile => {
    const stored = readProfileFromStorage();
    return buildProfileForAi(stored ?? profile);
  }, [profile]);

  const pushToast = useCallback((toast: Omit<Toast, "id">) => {
    const id = makeId();
    setToasts((prev) => [...prev, { id, ...toast }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((entry) => entry.id !== id));
    }, 3000);
  }, []);

  const saveProfile = useCallback(
    (next: Profile) => {
      setProfile(next);
      window.localStorage.setItem(LS_PROFILE_KEY, JSON.stringify(next));
      pushToast({
        title: "Profile saved",
        description: "Your readiness score was recalculated.",
        tone: "success",
      });
    },
    [pushToast],
  );

  const addScholarshipToPlanner = useCallback(
    (id: string) => {
      setPlannerItems((prev) => {
        if (prev.some((item) => item.scholarshipId === id)) return prev;
        return [...prev, { scholarshipId: id, tasks: [] }];
      });
      setSelectedPlannerId(id);
      pushToast({
        title: "Added to planner",
        description: "You can now manage tasks in Planner.",
        tone: "success",
      });
    },
    [pushToast],
  );

  const removeScholarshipFromPlanner = useCallback(
    (id: string) => {
      setPlannerItems((prev) => {
        const next = prev.filter((item) => item.scholarshipId !== id);
        if (selectedPlannerId === id) {
          setSelectedPlannerId(next[0]?.scholarshipId ?? null);
        }
        return next;
      });
      pushToast({
        title: "Scholarship removed",
        tone: "info",
      });
    },
    [pushToast, selectedPlannerId],
  );

  const addTask = useCallback(
    (scholarshipId: string, task: Omit<PlannerTask, "id" | "column">) => {
      const nextTask: PlannerTask = { ...task, id: makeId(), column: "todo" };
      setPlannerItems((prev) =>
        prev.map((item) =>
          item.scholarshipId === scholarshipId
            ? { ...item, tasks: [...item.tasks, nextTask] }
            : item,
        ),
      );
      pushToast({ title: "Task added", description: "New task added to To Do." });
    },
    [pushToast],
  );

  const moveTask = useCallback(
    (scholarshipId: string, taskId: string, targetColumn: TaskColumn) => {
      setPlannerItems((prev) =>
        prev.map((item) => {
          if (item.scholarshipId !== scholarshipId) return item;
          return {
            ...item,
            tasks: item.tasks.map((task) =>
              task.id === taskId ? { ...task, column: targetColumn } : task,
            ),
          };
        }),
      );
    },
    [],
  );

  const updateTaskDone = useCallback(
    (scholarshipId: string, taskId: string, done: boolean) => {
      moveTask(scholarshipId, taskId, done ? "done" : "todo");
    },
    [moveTask],
  );

  const runAiMatch = useCallback(async (): Promise<boolean> => {
    const runId = ++matchRunCounterRef.current;
    setAiBusyCount((v) => v + 1);
    try {
      const profilePayload = getProfileForAi();
      const scholarshipPayload = scholarships.map((s) => ({
        id: s.id,
        name: s.name,
        country: s.country,
        degree: s.degree,
        funding: s.funding,
        deadline: s.deadline,
        tags: s.tags,
        fieldHints: s.fieldHints,
        languageHints: s.languageHints,
      }));
      const programPayload = programs.map((p) => ({
        id: p.id,
        name: p.name,
        country: p.country,
        field: p.field,
        duration: p.duration,
        funding: p.funding,
        deadline: p.deadline,
        tags: p.tags,
      }));
      const competitionPayload = competitions.map((c) => ({
        id: c.id,
        name: c.name,
        scope: c.scope,
        field: c.field,
        prize: c.prize,
        deadline: c.deadline,
        tags: c.tags,
      }));
      const fellowshipPayload = fellowships.map((f) => ({
        id: f.id,
        name: f.name,
        country: f.country,
        focus: f.focus,
        funding: f.funding,
        deadline: f.deadline,
        tags: f.tags,
      }));

      const requestPayload: Record<string, unknown> = {
        profile: {
          fullName: profilePayload.fullName,
          dateOfBirth: profilePayload.dateOfBirth,
          nationality: profilePayload.nationality,
          countryOfResidence: profilePayload.countryOfResidence,
          educationLevel: profilePayload.educationLevel,
          institution: profilePayload.institution,
          gpa: profilePayload.gpa,
          graduationYear: profilePayload.graduationYear,
          fieldOfStudy: profilePayload.fieldOfStudy,
          testScores: profilePayload.testScores,
          intendedDegree: profilePayload.intendedDegree,
          intendedField: profilePayload.intendedField,
          targetCountries: profilePayload.targetCountries,
          startYear: profilePayload.startYear,
          motivation: profilePayload.motivation,
          bigGoal: profilePayload.bigGoal,
        },
      };
      if (scholarshipPayload.length > 0) requestPayload.scholarships = scholarshipPayload;
      if (programPayload.length > 0) requestPayload.programs = programPayload;
      if (competitionPayload.length > 0) requestPayload.competitions = competitionPayload;
      if (fellowshipPayload.length > 0) requestPayload.fellowships = fellowshipPayload;
      console.log("[OpenAI] Analyze matches — request payload:", requestPayload);
      const response = await fetch("/api/ai/match", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(requestPayload),
      });
      console.log("[OpenAI] Analyze matches — HTTP status:", response.status);

      if (!response.ok) {
        const errorText = await response.text();
        let errBody: unknown = errorText || null;
        if (errorText) {
          try {
            errBody = JSON.parse(errorText);
          } catch {
            // Keep plain text body when backend did not return JSON.
          }
        }
        console.log("[OpenAI] Analyze matches — error response:", response.status, errBody);
        if (runId !== matchRunCounterRef.current) return false;
        clearStoredMatchResults();
        setLastAiMatchResponse({ ok: false, status: response.status, body: errBody });
        window.localStorage.setItem(
          LS_AI_MATCH_RESPONSE_KEY,
          JSON.stringify({ ok: false, status: response.status, body: errBody }),
        );
        pushToast({
          title: "AI match unavailable",
          description: "Could not load match scores.",
          tone: "info",
        });
        return false;
      }

      const data = (await response.json()) as {
        opportunities?: Array<{ id?: unknown; match_score?: unknown }>;
        topMatches?: Array<{ id?: unknown; score?: unknown }>;
        matches?: Record<string, unknown>;
      };
      if (runId !== matchRunCounterRef.current) return false;
      setLastAiMatchResponse({ ok: true, status: response.status, body: data });
      window.localStorage.setItem(
        LS_AI_MATCH_RESPONSE_KEY,
        JSON.stringify({ ok: true, status: response.status, body: data }),
      );
      console.log("[OpenAI] Analyze matches — API JSON response:", data);

      const normalized: Record<string, number> = {};
      let parsedOpportunities: AiMatchOpportunity[] = [];
      if (Array.isArray(data.opportunities)) {
        parsedOpportunities = data.opportunities
          .map((item) => {
            const id = typeof item?.id === "string" ? item.id.trim() : "";
            const title = typeof (item as { title?: unknown })?.title === "string"
              ? ((item as { title: string }).title || "").trim()
              : "";
            const scoreRaw = item?.match_score;
            const n = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
            if (!id || !title || !Number.isFinite(n)) return null;
            return {
              id,
              title,
              provider:
                typeof (item as { provider?: unknown })?.provider === "string"
                  ? (item as { provider: string }).provider
                  : undefined,
              official_url:
                typeof (item as { official_url?: unknown })?.official_url === "string"
                  ? (item as { official_url: string }).official_url
                  : undefined,
              country:
                typeof (item as { country?: unknown })?.country === "string"
                  ? (item as { country: string }).country
                  : undefined,
              category:
                typeof (item as { category?: unknown })?.category === "string"
                  ? (item as { category: string }).category.toLowerCase()
                  : undefined,
              degree_level: Array.isArray((item as { degree_level?: unknown }).degree_level)
                ? (item as { degree_level: string[] }).degree_level.filter(
                    (v) => typeof v === "string",
                  )
                : undefined,
              funding_type:
                typeof (item as { funding_type?: unknown })?.funding_type === "string"
                  ? (item as { funding_type: string }).funding_type
                  : undefined,
              amount_text:
                typeof (item as { amount_text?: unknown })?.amount_text === "string"
                  ? (item as { amount_text: string }).amount_text
                  : undefined,
              deadline_raw:
                typeof (item as { deadline_raw?: unknown })?.deadline_raw === "string"
                  ? (item as { deadline_raw: string }).deadline_raw
                  : undefined,
              deadline_iso:
                typeof (item as { deadline_iso?: unknown })?.deadline_iso === "string"
                  ? (item as { deadline_iso: string }).deadline_iso
                  : undefined,
              match_score: Math.min(100, Math.max(0, Math.round(n))),
              match_reason:
                typeof (item as { match_reason?: unknown })?.match_reason === "string"
                  ? (item as { match_reason: string }).match_reason
                  : undefined,
              missing: Array.isArray((item as { missing?: unknown }).missing)
                ? (item as { missing: string[] }).missing.filter((v) => typeof v === "string")
                : undefined,
              tags: Array.isArray((item as { tags?: unknown }).tags)
                ? (item as { tags: string[] }).tags.filter((v) => typeof v === "string")
                : undefined,
            } as AiMatchOpportunity;
          })
          .filter((v): v is AiMatchOpportunity => v !== null)
          .slice(0, 12);

        for (const item of parsedOpportunities) {
          const id = typeof item?.id === "string" ? item.id : "";
          const scoreRaw = item.match_score;
          const n = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
          if (!id || !Number.isFinite(n)) continue;
          normalized[id] = Math.min(100, Math.max(0, Math.round(n)));
        }
      } else if (Array.isArray(data.topMatches)) {
        for (const item of data.topMatches.slice(0, 5)) {
          const id = typeof item?.id === "string" ? item.id : "";
          const scoreRaw = item?.score;
          const n = typeof scoreRaw === "number" ? scoreRaw : Number(scoreRaw);
          if (!id || !Number.isFinite(n)) continue;
          normalized[id] = Math.min(100, Math.max(0, Math.round(n)));
        }
      } else if (data.matches && typeof data.matches === "object") {
        const raw = data.matches;
        const allOpportunityIds = [
          ...scholarships.map((s) => s.id),
          ...programs.map((p) => p.id),
          ...competitions.map((c) => c.id),
          ...fellowships.map((f) => f.id),
        ];
        const idsToNormalize =
          allOpportunityIds.length > 0
            ? allOpportunityIds
            : Object.keys(raw).filter((id) => typeof id === "string" && id.trim().length > 0);
        for (const id of idsToNormalize) {
          const v = raw[id];
          const n = typeof v === "number" ? v : Number(v);
          if (!Number.isFinite(n)) continue;
          normalized[id] = Math.min(100, Math.max(0, Math.round(n)));
        }
      }

      if (Object.keys(normalized).length === 0) {
        if (runId !== matchRunCounterRef.current) return false;
        const emptyBody = data;
        clearStoredMatchResults();
        setLastAiMatchResponse({ ok: true, status: response.status, body: emptyBody });
        pushToast({
          title: "AI match unavailable",
          description: "No scores returned. Try again later.",
          tone: "info",
        });
        return false;
      }

      if (runId !== matchRunCounterRef.current) return false;

      setAiMatches(normalized);
      setAiMatchOpportunities(parsedOpportunities);
      const now = Date.now();
      setLastAiMatchAt(now);
      window.localStorage.setItem(LS_AI_MATCHES_KEY, JSON.stringify(normalized));
      window.localStorage.setItem(
        LS_AI_MATCH_OPPORTUNITIES_KEY,
        JSON.stringify(parsedOpportunities),
      );
      window.localStorage.setItem(LS_AI_MATCH_AT_KEY, String(now));
      console.log("[OpenAI] Analyze matches — normalized scores:", normalized);
      pushToast({
        title: "AI analysis complete",
        description: `Match scores for ${Object.keys(normalized).length} opportunities.`,
        tone: "success",
      });
      return true;
    } catch (error) {
      console.error("[AI] runAiMatch failed", error);
      if (runId !== matchRunCounterRef.current) return false;
      const networkErrorBody = { error: error instanceof Error ? error.message : "Unknown error" };
      clearStoredMatchResults();
      setLastAiMatchResponse({ ok: false, status: 0, body: networkErrorBody });
      window.localStorage.setItem(
        LS_AI_MATCH_RESPONSE_KEY,
        JSON.stringify({ ok: false, status: 0, body: networkErrorBody }),
      );
      pushToast({
        title: "AI match unavailable",
        description: "Network error. Match list cleared.",
        tone: "info",
      });
      return false;
    } finally {
      setAiBusyCount((v) => v - 1);
    }
  }, [clearStoredMatchResults, getProfileForAi, pushToast]);

  const generateAiPlan = useCallback(
    async (scholarshipId: string) => {
      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      const opportunity = aiMatchOpportunities.find((op) => op.id === scholarshipId);
      if (!scholarship && !opportunity) return;

      setAiBusyCount((v) => v + 1);
      try {
        const profilePayload = getProfileForAi();
        const scholarshipWithBody = scholarship as (Scholarship & { body?: unknown }) | undefined;
        const scholarshipBody =
          typeof scholarshipWithBody?.body === "string" ? scholarshipWithBody.body : "";
        const selectedName = scholarship?.name || opportunity?.title || scholarshipId;
        const selectedDeadline =
          scholarship?.deadline ||
          opportunity?.deadline_iso ||
          opportunity?.deadline_raw ||
          "Unknown";
        const planRequestPayload = {
          scholarship: selectedName,
          deadline: selectedDeadline,
          scholarshipBody,
          selectedScholarship: {
            id: scholarship?.id || opportunity?.id || scholarshipId,
            name: selectedName,
            deadline: selectedDeadline,
            country: scholarship?.country || opportunity?.country || "",
            funding: scholarship?.funding || opportunity?.funding_type || "",
            degree: scholarship?.degree || (opportunity?.degree_level?.join(", ") ?? ""),
            tags: scholarship?.tags || opportunity?.tags || [],
            fieldHints: scholarship?.fieldHints || [],
            languageHints: scholarship?.languageHints || [],
            body: scholarshipBody,
          },
          profile: profilePayload,
        };
        console.log("[AI] planner.generateAiPlan request payload:", planRequestPayload);
        const response = await fetch("/api/ai/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(planRequestPayload),
        });
        const rawPlanResponse = await response.clone().text();
        console.log("[AI] planner.generateAiPlan response:", {
          status: response.status,
          body: rawPlanResponse,
        });

        if (!response.ok) {
          throw new Error(`Plan API failed with status ${response.status}`);
        }

        const payload = (await response.json()) as AiPlanResponse;
        const apiTasks = payload.tasks ?? [];

        const generated: PlannerTask[] =
          apiTasks.length > 0
            ? apiTasks.map((task) => ({
                id: makeId(),
                title: task.title?.trim() || "Untitled task",
                priority: task.priority === "High" || task.priority === "Low" ? task.priority : "Medium",
                description: task.description || "AI suggested this task based on your selected scholarship.",
                dueDate: task.dueDate,
                column: task.column === "done" || task.column === "inProgress" ? task.column : "todo",
              }))
            : [];

        const fallbackDeadlineSource = scholarship?.deadline || opportunity?.deadline_iso || "";
        const deadlineDate = fallbackDeadlineSource.includes(".")
          ? new Date(fallbackDeadlineSource.split(".").reverse().join("-"))
          : new Date(fallbackDeadlineSource || Date.now() + 1000 * 60 * 60 * 24 * 60);
        const fallbackTasks: PlannerTask[] = aiGeneratedCheveningTemplate.map(
          ([title, priority], index) => {
            const dueDate = new Date(deadlineDate);
            dueDate.setDate(deadlineDate.getDate() - (60 - index * 7));
            return {
              id: makeId(),
              title,
              priority: priority as Priority,
              description: "AI suggested this task based on your selected scholarship.",
              dueDate: dueDate.toISOString().slice(0, 10),
              column: "todo",
            };
          },
        );

        const nextTodoTasks = generated.length > 0 ? generated : fallbackTasks;

        setPlannerItems((prev) =>
          prev.map((item) =>
            item.scholarshipId === scholarshipId
              ? {
                  ...item,
                  tasks: [...nextTodoTasks, ...item.tasks.filter((t) => t.column !== "todo")],
                }
              : item,
          ),
        );

        pushToast({
          title: "AI prep plan generated",
          description: "Your To Do column now has a full prep sequence.",
          tone: "success",
        });
      } catch (error) {
        console.error("[AI] generateAiPlan failed", error);
        pushToast({
          title: "AI plan failed",
          description: "Could not generate plan from AI. Please try again.",
          tone: "info",
        });
      } finally {
        setAiBusyCount((v) => v - 1);
      }
    },
    [aiMatchOpportunities, getProfileForAi, pushToast],
  );

  const reviewEssay = useCallback(
    async (text: string, scholarshipId: string) => {
      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      setAiBusyCount((v) => v + 1);
      try {
        const reviewRequestPayload = {
          essay: text,
          scholarship: scholarship?.name || scholarshipId,
        };
        console.log("[AI] reviewEssay request payload:", reviewRequestPayload);
        const response = await fetch("/api/ai/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(reviewRequestPayload),
        });
        const rawReviewResponse = await response.clone().text();
        console.log("[AI] reviewEssay response:", {
          status: response.status,
          body: rawReviewResponse,
        });

        if (!response.ok) {
          throw new Error(`Review API failed with status ${response.status}`);
        }

        const data = (await response.json()) as Partial<EssayReviewResult>;
        const result: EssayReviewResult = {
          overall: Number(data.overall ?? 0),
          authenticity: Number(data.authenticity ?? 0),
          relevance: Number(data.relevance ?? 0),
          clarity: Number(data.clarity ?? 0),
          motivation: Number(data.motivation ?? 0),
          strengths: Array.isArray(data.strengths) ? data.strengths : [],
          improvements: Array.isArray(data.improvements) ? data.improvements : [],
          fixes: Array.isArray(data.fixes) ? data.fixes : [],
          verdict: typeof data.verdict === "string" ? data.verdict : "",
        };

        const payload: StoredEssayReview = {
          scholarshipId,
          essay: text,
          result,
          updatedAt: Date.now(),
        };
        setLastEssayReview(payload);
        window.localStorage.setItem(LS_ESSAY_REVIEW_RESULT_KEY, JSON.stringify(payload));

        return { result };
      } catch (error) {
        console.error("[AI] reviewEssay failed", error);
        pushToast({
          title: "Essay review failed",
          description: "Could not get AI feedback right now. Please retry.",
          tone: "info",
        });
        return { result: undefined };
      } finally {
        setAiBusyCount((v) => v - 1);
      }
    },
    [pushToast],
  );

  const readiness = useMemo(() => calcReadinessScore(profile), [profile]);

  const value = useMemo<AppContextType>(
    () => ({
      profile,
      saveProfile,
      syncProfile,
      lastAiMatchAt,
      readiness,
      scholarships,
      plannerItems,
      selectedPlannerId,
      setSelectedPlannerId,
      addScholarshipToPlanner,
      removeScholarshipFromPlanner,
      addTask,
      moveTask,
      updateTaskDone,
      generateAiPlan,
      runAiMatch,
      clearMatchResults,
      aiMatches,
      aiMatchOpportunities,
      lastAiMatchResponse,
      aiOperationRunning: aiBusyCount > 0,
      toasts,
      removeToast: (id) => setToasts((prev) => prev.filter((t) => t.id !== id)),
      isPremium,
      setIsPremium,
      reviewEssay,
      lastEssayReview,
    }),
    [
      profile,
      saveProfile,
      syncProfile,
      lastAiMatchAt,
      readiness,
      plannerItems,
      selectedPlannerId,
      addScholarshipToPlanner,
      removeScholarshipFromPlanner,
      addTask,
      moveTask,
      updateTaskDone,
      generateAiPlan,
      runAiMatch,
      clearMatchResults,
      aiMatches,
      aiMatchOpportunities,
      lastAiMatchResponse,
      aiBusyCount,
      toasts,
      isPremium,
      reviewEssay,
      lastEssayReview,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within AppProvider");
  return context;
}

export function useUpcomingDeadlines() {
  const { plannerItems, scholarships } = useApp();
  const results = plannerItems
    .map((item) => scholarships.find((s) => s.id === item.scholarshipId))
    .filter(Boolean)
    .map((scholarship) => ({
      name: scholarship!.name,
      deadline: scholarship!.deadline,
      days: daysUntil(scholarship!.deadline),
    }))
    .sort((a, b) => a.days - b.days);
  return results;
}
