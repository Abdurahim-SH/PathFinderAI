"use client";

import { usePathname } from "next/navigation";
import { useApp } from "@/context/app-context";
import { LoadingDots, PremiumAiOverlay } from "@/components/loading-views";
import { cn } from "@/lib/utils";

export function GlobalOverlays() {
  const { aiOperationRunning, toasts, removeToast } = useApp();
  const pathname = usePathname();
  const aiVariant = pathname?.includes("/planner")
    ? "plan"
    : pathname?.includes("/essay-review")
      ? "review"
      : pathname?.includes("/discover")
        ? null
        : "match";

  return (
    <>
      <div className="fixed bottom-20 right-4 z-50 space-y-2 md:bottom-4">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={cn(
              "min-w-[260px] rounded-xl border bg-[var(--surface)] p-3",
              toast.tone === "success" ? "border-[var(--green)]/40" : "border-[var(--border)]",
            )}
            role="status"
            onClick={() => removeToast(toast.id)}
          >
            <p className="text-sm font-semibold text-[var(--text-primary)]">{toast.title}</p>
            {toast.description ? (
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{toast.description}</p>
            ) : null}
          </div>
        ))}
      </div>

      {aiOperationRunning && aiVariant ? <PremiumAiOverlay variant={aiVariant} /> : null}
      {aiOperationRunning ? (
        <div className="fixed bottom-20 right-4 z-[85] rounded-full border border-[var(--border-bright)] bg-[var(--surface)]/95 px-3 py-2 md:bottom-4">
          <LoadingDots />
        </div>
      ) : null}
    </>
  );
}
