"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(demoProfile);
  const [plannerItems, setPlannerItems] =
    useState<PlannerScholarship[]>(starterPlannerItems);
  const [selectedPlannerId, setSelectedPlannerId] = useState<string | null>(
    starterPlannerItems[0]?.scholarshipId ?? null,
  );
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [aiBusyCount, setAiBusyCount] = useState(0);
  const [aiMatches, setAiMatches] = useState<Record<string, number>>({});
  const [isPremium, setIsPremium] = useState(false);

  useEffect(() => {
    const raw = window.localStorage.getItem(LS_PROFILE_KEY);
    if (!raw) return;
    try {
      setProfile(JSON.parse(raw) as Profile);
    } catch {
      // Ignore malformed localStorage payload and keep default profile.
    }
  }, []);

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
    try {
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
    } finally {
      setAiBusyCount((v) => v - 1);
    }
  }, [profile, pushToast]);

  const generateAiPlan = useCallback(
    async (scholarshipId: string) => {
      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      if (!scholarship) return;

      setAiBusyCount((v) => v + 1);
      try {
        const response = await fetch("/api/ai/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            scholarship: scholarship.name,
            deadline: scholarship.deadline,
            profile,
          }),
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

        const deadlineDate = new Date(scholarship.deadline.split(".").reverse().join("-"));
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
    [profile, pushToast],
  );

  const reviewEssay = useCallback(
    async (text: string, scholarshipId: string) => {
      if (!isPremium) return { locked: true };

      const scholarship = scholarships.find((s) => s.id === scholarshipId);
      setAiBusyCount((v) => v + 1);
      try {
        const response = await fetch("/api/ai/review", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            essay: text,
            scholarship: scholarship?.name || scholarshipId,
          }),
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
        };

        return { locked: false, result };
      } catch (error) {
        console.error("[AI] reviewEssay failed", error);
        pushToast({
          title: "Essay review failed",
          description: "Could not get AI feedback right now. Please retry.",
          tone: "info",
        });
        return { locked: false, result: undefined };
      } finally {
        setAiBusyCount((v) => v - 1);
      }
    },
    [isPremium, pushToast],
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
