"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { demoProfile, scholarships, starterPlannerItems } from "@/lib/data";
import {
  EssayReviewResult,
  PlannerScholarship,
  PlannerTask,
  Priority,
  Profile,
  Scholarship,
  TaskColumn,
} from "@/lib/types";
import { calcReadinessScore, calcScholarshipMatch, daysUntil } from "@/lib/utils";

type Toast = { id: string; title: string; description?: string; tone?: "success" | "info" };

type AppContextType = {
  profile: Profile;
  saveProfile: (next: Profile) => void;
  readiness: { score: number; tips: string[] };
  scholarships: Scholarship[];
  plannerItems: PlannerScholarship[];
  selectedPlannerId: string | null;
  setSelectedPlannerId: (id: string) => void;
  addScholarshipToPlanner: (id: string) => void;
  addTask: (scholarshipId: string, task: Omit<PlannerTask, "id" | "column">) => void;
  moveTask: (
    scholarshipId: string,
    taskId: string,
    targetColumn: TaskColumn,
  ) => void;
  updateTaskDone: (scholarshipId: string, taskId: string, done: boolean) => void;
  generateAiPlan: (scholarshipId: string) => Promise<void>;
  runAiMatch: () => Promise<void>;
  aiMatches: Record<string, number>;
  aiOperationRunning: boolean;
  toasts: Toast[];
  removeToast: (id: string) => void;
  isPremium: boolean;
  setIsPremium: (value: boolean) => void;
  reviewEssay: (
    text: string,
    scholarshipId: string,
  ) => Promise<{ locked: boolean; result?: EssayReviewResult }>;
};

const AppContext = createContext<AppContextType | null>(null);

const LS_PROFILE_KEY = "pathfinder.profile";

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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(() => {
    if (typeof window === "undefined") return demoProfile;
    const raw = window.localStorage.getItem(LS_PROFILE_KEY);
    if (!raw) return demoProfile;
    try {
      return JSON.parse(raw) as Profile;
    } catch {
      return demoProfile;
    }
  });
  const [plannerItems, setPlannerItems] =
    useState<PlannerScholarship[]>(starterPlannerItems);
  const [selectedPlannerId, setSelectedPlannerId] = useState<string | null>(
    starterPlannerItems[0]?.scholarshipId ?? null,
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [aiBusyCount, setAiBusyCount] = useState(0);
  const [aiMatches, setAiMatches] = useState<Record<string, number>>({});
  const [isPremium, setIsPremium] = useState(false);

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

  const runAiMatch = useCallback(async () => {
    setAiBusyCount((v) => v + 1);
    await fetch("/api/ai/match", { method: "POST" });
    await new Promise((resolve) => window.setTimeout(resolve, 1500));
    const computed = Object.fromEntries(
      scholarships.map((scholarship) => [
        scholarship.id,
        calcScholarshipMatch(profile, scholarship),
      ]),
    );
    setAiMatches(computed);
    pushToast({
      title: "AI analysis complete",
      description: "Analyzed 22 opportunities across 4 categories.",
      tone: "success",
    });
    setAiBusyCount((v) => v - 1);
  }, [profile, pushToast]);

  const generateAiPlan = useCallback(
    async (scholarshipId: string) => {
      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      if (!scholarship) return;

      setAiBusyCount((v) => v + 1);
      await fetch("/api/ai/plan", { method: "POST" });
      await new Promise((resolve) => window.setTimeout(resolve, 2000));

      const deadlineDate = new Date(scholarship.deadline.split(".").reverse().join("-"));
      const generated: PlannerTask[] = aiGeneratedCheveningTemplate.map(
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

      setPlannerItems((prev) =>
        prev.map((item) =>
          item.scholarshipId === scholarshipId
            ? {
                ...item,
                tasks: [...generated, ...item.tasks.filter((t) => t.column !== "todo")],
              }
            : item,
        ),
      );

      pushToast({
        title: "AI prep plan generated",
        description: "Your To Do column now has a full prep sequence.",
        tone: "success",
      });
      setAiBusyCount((v) => v - 1);
    },
    [pushToast],
  );

  const reviewEssay = useCallback(
    async (text: string, scholarshipId: string) => {
      if (!isPremium) return { locked: true };

      setAiBusyCount((v) => v + 1);
      await fetch("/api/ai/review", { method: "POST" });
      await new Promise((resolve) => window.setTimeout(resolve, 2000));
      setAiBusyCount((v) => v - 1);

      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      const base = Math.min(82, 55 + Math.floor(text.length / 30));
      const result: EssayReviewResult = {
        overall: base,
        authenticity: 20,
        relevance: scholarship?.fieldHints.includes(profile.fieldOfStudy) ? 22 : 18,
        clarity: 19,
        motivation: 21,
        strengths: [
          "Strong personal motivation and clear long-term vision.",
          "Good connection between your background and target program.",
          "Confident tone with concrete examples.",
        ],
        improvements: [
          "Open with a sharper hook in the first paragraph.",
          "Use one measurable impact metric from your projects.",
          "Tighten transitions between paragraphs 2 and 3.",
        ],
        fixes: [
          "Replace general claims with one real achievement sentence.",
          "Add scholarship-specific phrase showing direct fit.",
          "Close with timeline: study plan -> post-grad impact in Uzbekistan.",
        ],
      };

      return { locked: false, result };
    },
    [isPremium, profile.fieldOfStudy],
  );

  const readiness = useMemo(() => calcReadinessScore(profile), [profile]);

  const value = useMemo<AppContextType>(
    () => ({
      profile,
      saveProfile,
      readiness,
      scholarships,
      plannerItems,
      selectedPlannerId,
      setSelectedPlannerId,
      addScholarshipToPlanner,
      addTask,
      moveTask,
      updateTaskDone,
      generateAiPlan,
      runAiMatch,
      aiMatches,
      aiOperationRunning: aiBusyCount > 0,
      toasts,
      removeToast: (id) => setToasts((prev) => prev.filter((t) => t.id !== id)),
      isPremium,
      setIsPremium,
      reviewEssay,
    }),
    [
      profile,
      saveProfile,
      readiness,
      plannerItems,
      selectedPlannerId,
      addScholarshipToPlanner,
      addTask,
      moveTask,
      updateTaskDone,
      generateAiPlan,
      runAiMatch,
      aiMatches,
      aiBusyCount,
      toasts,
      isPremium,
      reviewEssay,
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
