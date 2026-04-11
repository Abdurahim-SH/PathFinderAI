"use client";

import { Loader2 } from "lucide-react";
import { useApp } from "@/context/app-context";
import { cn } from "@/lib/utils";

export function GlobalOverlays() {
  const { aiOperationRunning, toasts, removeToast } = useApp();

  return (
    <>
      <div className="fixed bottom-20 right-4 z-50 space-y-2 md:bottom-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "min-w-[260px] rounded-lg border bg-white p-3 shadow-sm",
              toast.tone === "success" ? "border-emerald-200" : "border-zinc-200",
            )}
            role="status"
            onClick={() => removeToast(toast.id)}
          >
            <p className="text-sm font-semibold text-zinc-900">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-xs text-zinc-500">{toast.description}</p>
            ) : null}
          </div>
        ))}
      </div>

      {aiOperationRunning ? (
        <div className="fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full border border-violet-200 bg-white px-3 py-2 text-xs shadow-sm md:bottom-4 md:right-4">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-violet-500" />
          <span className="font-medium text-zinc-700">PathFinder AI is thinking...</span>
          <span className="h-2 w-2 animate-pulse rounded-full bg-violet-500" />
        </div>
      ) : null}
    </>
  );
}
