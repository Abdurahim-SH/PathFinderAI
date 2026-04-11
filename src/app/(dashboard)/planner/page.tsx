"use client";

import { useMemo, useState } from "react";
import {
  AiButton,
  Button,
  Card,
  Input,
  Pill,
  SectionTitle,
  Select,
  Skeleton,
  Textarea,
} from "@/components/ui";
import { useApp, useUpcomingDeadlines } from "@/context/app-context";
import { Priority, TaskColumn } from "@/lib/types";
import { daysUntil } from "@/lib/utils";

type DraftTask = { title: string; dueDate?: string; priority: Priority; description?: string };

export default function PlannerPage() {
  const {
    plannerItems,
    scholarships,
    aiMatchOpportunities,
    selectedPlannerId,
    setSelectedPlannerId,
    moveTask,
    updateTaskDone,
    addTask,
    generateAiPlan,
  } = useApp();
  const [showModal, setShowModal] = useState(false);
  const [weeklyReminder, setWeeklyReminder] = useState(true);
  const [email, setEmail] = useState("malik@example.com");
  const [telegramReminder, setTelegramReminder] = useState(false);
  const [telegramBot, setTelegramBot] = useState("@PathFinderReminderBot");
  const [telegramChatId, setTelegramChatId] = useState("");
  const [aiLoading, setAiLoading] = useState(false);
  const [draft, setDraft] = useState<DraftTask>({ title: "", priority: "Medium" });
  const upcoming = useUpcomingDeadlines();

  const opportunityById = useMemo(
    () => new Map(aiMatchOpportunities.map((op) => [op.id, op])),
    [aiMatchOpportunities],
  );
  const daysUntilDate = (value?: string) => {
    if (!value) return null;
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    return Math.ceil((d.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24));
  };

  const selectedPlanner = plannerItems.find((p) => p.scholarshipId === selectedPlannerId) ?? null;
  const selectedScholarship = scholarships.find((s) => s.id === selectedPlannerId) ?? null;
  const selectedOpportunity = selectedPlannerId ? opportunityById.get(selectedPlannerId) : undefined;

  const grouped = useMemo(() => {
    const tasks = selectedPlanner?.tasks ?? [];
    return {
      todo: tasks.filter((t) => t.column === "todo"),
      inProgress: tasks.filter((t) => t.column === "inProgress"),
      done: tasks.filter((t) => t.column === "done"),
    };
  }, [selectedPlanner]);

  const doneCount = grouped.done.length;
  const total = (selectedPlanner?.tasks.length ?? 0) || 1;
  const progress = Math.round((doneCount / total) * 100);

  const onGenerate = async () => {
    if (!selectedPlannerId) return;
    console.log("[AI] Generate AI Prep Plan clicked", {
      source: "planner.generate-plan",
      scholarshipId: selectedPlannerId,
    });
    setAiLoading(true);
    await generateAiPlan(selectedPlannerId);
    setAiLoading(false);
  };

  return (
    <div className="space-y-5">
      <SectionTitle title="Planner" subtitle="Track each scholarship with a deadline-driven action board." />

      <div className="grid gap-4 xl:grid-cols-[300px_1fr]">
        <Card className="space-y-3">
          <h2 className="font-semibold text-zinc-900">My Scholarships</h2>
          {plannerItems.length === 0 ? (
            <p className="text-sm text-zinc-500">No scholarships added yet — go to Discover.</p>
          ) : (
            plannerItems.map((item) => {
              const scholarship = scholarships.find((s) => s.id === item.scholarshipId);
              const opportunity = opportunityById.get(item.scholarshipId);
              const title = scholarship?.name || opportunity?.title || item.scholarshipId;
              const daysLeft = scholarship
                ? daysUntil(scholarship.deadline)
                : (daysUntilDate(opportunity?.deadline_iso || opportunity?.deadline_raw) ?? null);
              const done = item.tasks.filter((t) => t.column === "done").length;
              const percent = item.tasks.length ? Math.round((done / item.tasks.length) * 100) : 0;
              return (
                <button
                  key={item.scholarshipId}
                  onClick={() => setSelectedPlannerId(item.scholarshipId)}
                  className={`w-full rounded-lg border p-3 text-left ${
                    selectedPlannerId === item.scholarshipId
                      ? "border-indigo-200 bg-indigo-50"
                      : "border-zinc-200 bg-white"
                  }`}
                >
                  <p className="text-sm font-semibold text-zinc-900">{title}</p>
                  <p className="mt-1 text-xs text-zinc-500">
                    {daysLeft == null ? "Deadline unknown" : `${daysLeft} days left`}
                  </p>
                  <div className="mt-2 h-2 rounded-full bg-zinc-200">
                    <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${percent}%` }} />
                  </div>
                </button>
              );
            })
          )}
        </Card>

        <div className="space-y-4">
          <Card>
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h3 className="font-semibold text-zinc-900">
                  {selectedScholarship?.name || selectedOpportunity?.title || "No scholarship selected"}
                </h3>
                <p className="text-sm text-zinc-500">
                  {doneCount} of {total} tasks complete •{" "}
                  {selectedScholarship
                    ? daysUntil(selectedScholarship.deadline)
                    : (daysUntilDate(selectedOpportunity?.deadline_iso || selectedOpportunity?.deadline_raw) ??
                      "--")}{" "}
                  days remaining
                </p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setShowModal(true)}>Add Task</Button>
                <AiButton onClick={onGenerate} disabled={!selectedPlannerId}>
                  Generate AI Prep Plan
                </AiButton>
              </div>
            </div>
            <div className="mt-3 h-2 rounded-full bg-zinc-200">
              <div className="h-2 rounded-full bg-indigo-500" style={{ width: `${progress}%` }} />
            </div>
          </Card>

          <div className="grid gap-3 md:grid-cols-3">
            {(["todo", "inProgress", "done"] as TaskColumn[]).map((column) => (
              <Card
                key={column}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  const taskId = e.dataTransfer.getData("taskId");
                  if (selectedPlannerId) moveTask(selectedPlannerId, taskId, column);
                }}
                className="min-h-[260px]"
              >
                <h4 className="mb-3 text-sm font-semibold text-zinc-700">
                  {column === "todo" ? "To Do" : column === "inProgress" ? "In Progress" : "Done"}
                </h4>
                <div className="space-y-2">
                  {(aiLoading ? new Array(3).fill(0) : grouped[column]).map((task, idx) =>
                    aiLoading ? (
                      <Skeleton className="h-20 w-full" key={`${column}-${idx}`} />
                    ) : (
                      <div
                        key={task.id}
                        draggable
                        onDragStart={(e) => e.dataTransfer.setData("taskId", task.id)}
                        className="rounded-md border border-zinc-200 bg-white p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium text-zinc-800">{task.title}</p>
                          <input
                            type="checkbox"
                            checked={task.column === "done"}
                            onChange={(e) =>
                              selectedPlannerId && updateTaskDone(selectedPlannerId, task.id, e.target.checked)
                            }
                          />
                        </div>
                        {task.dueDate ? <p className="mt-1 text-xs text-zinc-500">Due: {task.dueDate}</p> : null}
                        <div className="mt-2">
                          <Pill active={task.priority === "High"}>{task.priority}</Pill>
                        </div>
                      </div>
                    ),
                  )}
                </div>
              </Card>
            ))}
          </div>

          <Card>
            <details open>
              <summary className="cursor-pointer text-sm font-semibold text-zinc-800">Smart Reminder</summary>
              <div className="mt-3 space-y-3">
                <label className="flex items-center gap-2 text-sm text-zinc-700">
                  <input
                    type="checkbox"
                    checked={weeklyReminder}
                    onChange={(e) => setWeeklyReminder(e.target.checked)}
                  />
                  Weekly Reminders
                </label>
                {weeklyReminder ? (
                  <div className="rounded-md border border-zinc-200 bg-zinc-50 p-3">
                    <p className="text-sm text-zinc-700">
                      PathFinder will send you a weekly summary every Monday at 9:00 AM with your progress and upcoming deadlines.
                    </p>
                    <div className="mt-2 space-y-2">
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked
                          readOnly
                        />
                        Email
                      </label>
                      <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" />
                      <label className="flex items-center gap-2 text-sm text-zinc-700">
                        <input
                          type="checkbox"
                          checked={telegramReminder}
                          onChange={(e) => setTelegramReminder(e.target.checked)}
                        />
                        Telegram Bot
                      </label>
                      {telegramReminder ? (
                        <div className="space-y-2">
                          <Input
                            value={telegramBot}
                            onChange={(e) => setTelegramBot(e.target.value)}
                            placeholder="@your_bot_username"
                          />
                          <Input
                            value={telegramChatId}
                            onChange={(e) => setTelegramChatId(e.target.value)}
                            placeholder="Telegram chat ID"
                          />
                          <p className="text-xs text-zinc-500">
                            Start a chat with the bot first, then paste your chat ID.
                          </p>
                        </div>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs text-zinc-500">Next reminder: Monday, 9:00 AM</p>
                    <ul className="mt-2 space-y-1 text-xs text-zinc-600">
                      {upcoming.map((item) => (
                        <li key={item.name}>
                          {item.name} — {item.deadline} ({item.days} days)
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>
            </details>
          </Card>
        </div>
      </div>

      {showModal ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/30 p-4">
          <Card className="w-full max-w-md">
            <h3 className="text-lg font-semibold">Add Task</h3>
            <div className="mt-3 space-y-3">
              <Input
                placeholder="Task name"
                value={draft.title}
                onChange={(e) => setDraft((p) => ({ ...p, title: e.target.value }))}
              />
              <Input
                type="date"
                value={draft.dueDate ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, dueDate: e.target.value }))}
              />
              <Select
                value={draft.priority}
                onChange={(e) => setDraft((p) => ({ ...p, priority: e.target.value as Priority }))}
              >
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
              </Select>
              <Textarea
                rows={3}
                placeholder="Notes"
                value={draft.description ?? ""}
                onChange={(e) => setDraft((p) => ({ ...p, description: e.target.value }))}
              />
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowModal(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (!selectedPlannerId || !draft.title.trim()) return;
                    addTask(selectedPlannerId, draft);
                    setDraft({ title: "", priority: "Medium" });
                    setShowModal(false);
                  }}
                >
                  Save Task
                </Button>
              </div>
            </div>
          </Card>
        </div>
      ) : null}
    </div>
  );
}
