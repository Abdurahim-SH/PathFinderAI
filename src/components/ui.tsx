"use client";

import { Sparkles } from "lucide-react";
import { forwardRef, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { children: ReactNode }) {
  return (
    <div
      className={cn("rounded-lg border border-zinc-200 bg-white p-4 shadow-sm", className)}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  className,
  children,
  variant = "default",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "default" | "outline" | "ghost";
}) {
  const styles = {
    default:
      "bg-indigo-500 text-white hover:bg-indigo-600 disabled:cursor-not-allowed disabled:bg-indigo-300",
    outline: "border border-zinc-300 bg-white text-zinc-700 hover:bg-zinc-50",
    ghost: "bg-transparent text-zinc-700 hover:bg-zinc-100",
  };
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center rounded-md px-4 text-sm font-medium transition",
        styles[variant],
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function AiButton({
  className,
  children,
  locked,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { locked?: boolean }) {
  return (
    <button
      className={cn(
        "group relative inline-flex h-10 items-center justify-center gap-2 rounded-md border border-transparent bg-gradient-to-r from-indigo-500 to-violet-500 p-[1px] text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-70",
        className,
      )}
      {...props}
    >
      <span className="inline-flex h-full w-full items-center justify-center gap-2 rounded-[5px] bg-white px-4 text-zinc-800 group-hover:bg-zinc-50">
        <Sparkles className="h-4 w-4 text-violet-500" />
        {children}
        <span className="rounded-full bg-zinc-900 px-2 py-0.5 text-[10px] font-semibold text-white">
          PRO
        </span>
        {locked ? (
          <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] text-zinc-700">
            LOCK
          </span>
        ) : null}
      </span>
    </button>
  );
}

export const Input = forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(function Input(props, ref) {
  return (
    <input
      ref={ref}
      {...props}
      className={cn(
        "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2",
        props.className,
      )}
    />
  );
});

export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm outline-none ring-indigo-500 placeholder:text-zinc-400 focus:ring-2",
        props.className,
      )}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full rounded-md border border-zinc-300 bg-white px-3 text-sm outline-none ring-indigo-500 focus:ring-2",
        className,
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function SectionTitle({
  title,
  subtitle,
}: {
  title: string;
  subtitle?: string;
}) {
  return (
    <div className="mb-4">
      <h1 className="text-2xl font-semibold tracking-tight text-zinc-900">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-zinc-500">{subtitle}</p> : null}
    </div>
  );
}

export function Pill({
  children,
  active,
}: {
  children: ReactNode;
  active?: boolean;
}) {
  return (
    <span
      className={cn(
        "rounded-full px-2.5 py-1 text-xs font-medium",
        active ? "bg-indigo-100 text-indigo-700" : "bg-zinc-100 text-zinc-600",
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-zinc-200", className)} />;
}
