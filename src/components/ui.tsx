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
      className={cn(
        "rounded-xl border border-[var(--border)] bg-[var(--surface)] p-5 transition duration-200 ease-out hover:-translate-y-[1px] hover:border-[var(--border-bright)]",
        className,
      )}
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
      "bg-[#6366F1] text-white hover:bg-[#818CF8] hover:scale-[1.01] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60",
    outline:
      "border border-[var(--border-bright)] bg-transparent text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]",
    ghost: "bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]",
  };
  return (
    <button
      className={cn(
        "inline-flex min-h-11 items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium transition-all duration-150",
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
  locked = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { locked?: boolean }) {
  const disabled = Boolean(props.disabled || locked);
  return (
    <button
      className={cn(
        "group relative inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-transparent bg-gradient-to-br from-[#6366F1] to-[#8B5CF6] p-[1px] text-sm font-semibold text-white shadow-[0_0_0_rgba(99,102,241,0)] transition-all duration-150 hover:shadow-[0_0_20px_rgba(99,102,241,0.3)] disabled:cursor-not-allowed disabled:opacity-70",
        className,
      )}
      {...props}
      disabled={disabled}
      aria-disabled={disabled}
    >
      <span className="inline-flex h-full w-full items-center justify-center gap-2 rounded-[7px] bg-transparent px-4 text-white">
        <span className="text-sm leading-none">✦</span>
        <Sparkles className="h-4 w-4 text-white" />
        {children}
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
        "h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-dim)] focus:border-[var(--accent)]",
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
        "w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] outline-none placeholder:text-[var(--text-dim)] focus:border-[var(--accent)]",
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
        "h-11 w-full rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-3.5 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--accent)]",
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
      <h1 className="text-[28px] font-semibold tracking-tight text-[var(--text-primary)]">{title}</h1>
      {subtitle ? <p className="mt-1 text-sm text-[var(--text-secondary)]">{subtitle}</p> : null}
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
        "rounded-full border px-2.5 py-1 text-[11px] font-medium",
        active
          ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--accent-bright)]"
          : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-secondary)]",
      )}
    >
      {children}
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("pf-shimmer rounded-md", className)} />;
}
