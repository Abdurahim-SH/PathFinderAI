"use client";

import { useEffect, useMemo, useState } from "react";

type AiLoadingVariant = "match" | "plan" | "review" | "generic";

const AI_MESSAGES: Record<AiLoadingVariant, string[]> = {
  match: [
    "Reading your profile...",
    "Scanning scholarships...",
    "Analyzing competitions...",
    "Ranking by your fit...",
  ],
  plan: [
    "Reading scholarship requirements...",
    "Finding your gaps...",
    "Building your timeline...",
  ],
  review: [
    "Reading your essay...",
    "Checking authenticity...",
    "Scoring against criteria...",
    "Preparing feedback...",
  ],
  generic: ["Working on your request...", "Finishing details...", "Almost ready..."],
};

export function PremiumAiOverlay({ variant }: { variant: AiLoadingVariant }) {
  const messages = useMemo(() => AI_MESSAGES[variant] || AI_MESSAGES.generic, [variant]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [textVisible, setTextVisible] = useState(true);

  useEffect(() => {
    setActiveIndex(0);
    setTextVisible(true);
    const interval = window.setInterval(() => {
      setTextVisible(false);
      window.setTimeout(() => {
        setActiveIndex((prev) => (prev + 1) % messages.length);
        setTextVisible(true);
      }, 300);
    }, 1500);
    return () => window.clearInterval(interval);
  }, [messages]);

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[rgba(0,0,0,0.6)] backdrop-blur-sm">
      <div className="w-full max-w-md px-6 text-center">
        <p className="font-[var(--font-unbounded)] text-4xl font-semibold text-white">PathFinder</p>
        <div className="mx-auto mt-6 h-[2px] w-52 overflow-hidden rounded-full bg-white/20">
          <span className="pf-line-sweep block h-full w-1/2 bg-[#6366F1]" />
        </div>
        <p
          className={`mt-4 text-sm font-light text-white text-center transition-opacity duration-300 ${
            textVisible ? "opacity-100" : "opacity-0"
          }`}
        >
          {messages[activeIndex]}
        </p>
      </div>
    </div>
  );
}

export function LoadingDots({ className = "" }: { className?: string }) {
  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <span className="pf-dot h-2 w-2 rounded-full bg-indigo-500" />
      <span className="pf-dot pf-dot-delay-1 h-2 w-2 rounded-full bg-indigo-500" />
      <span className="pf-dot pf-dot-delay-2 h-2 w-2 rounded-full bg-indigo-500" />
    </div>
  );
}

export function DiscoverSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200/70 bg-white p-4 shadow-sm">
      <div className="pf-shimmer mb-3 h-4 w-2/3 rounded" />
      <div className="pf-shimmer mb-4 h-3 w-1/2 rounded" />
      <div className="mb-4 flex gap-2">
        <div className="pf-shimmer h-5 w-16 rounded-full" />
        <div className="pf-shimmer h-5 w-20 rounded-full" />
      </div>
      <div className="pf-shimmer h-8 w-full rounded-md" />
    </div>
  );
}
