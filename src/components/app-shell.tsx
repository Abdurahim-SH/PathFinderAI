"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookText, Compass, UserRound, CalendarDays } from "lucide-react";
import { useApp } from "@/context/app-context";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/profile", label: "Profile", mobileLabel: "Profile", icon: UserRound },
  { href: "/discover", label: "Discover", mobileLabel: "Discover", icon: Compass },
  { href: "/planner", label: "Planner", mobileLabel: "Planner", icon: CalendarDays },
  { href: "/essay-review", label: "Essay Review", mobileLabel: "Essay", icon: BookText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile } = useApp();
  const displayName = profile.fullName?.trim() || "Guest";
  const initials = displayName
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("");
  const currentPageLabel = navItems.find((item) => item.href === pathname)?.label || "PathFinder";

  return (
    <div className="pf-page-bg min-h-screen">
      <div className="pf-page-content mx-auto flex max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-[252px] shrink-0 border-r border-[var(--border)] bg-[var(--surface)] px-3 py-5 lg:flex lg:flex-col">
          <div className="mb-8 flex items-center gap-1 px-3">
            <p className="text-[20px] font-semibold text-[var(--text-primary)]">PathFinder</p>
            <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
          </div>
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex min-h-11 items-center gap-3 border-l-[3px] px-3 py-2 text-sm transition-all duration-150",
                    active
                      ? "border-l-[var(--accent)] bg-[var(--accent-dim)] text-[var(--text-primary)]"
                      : "border-l-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-2)] hover:text-[var(--text-primary)]",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--accent-dim)] text-sm font-semibold text-[var(--text-primary)]">
              {initials || "G"}
            </div>
            <div>
              <p className="text-sm font-medium text-[var(--text-primary)]">{displayName}</p>
              <span className="rounded-full border border-[var(--accent)] bg-[var(--accent-dim)] px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.08em] text-[var(--accent-bright)]">
                Beta
              </span>
            </div>
          </div>
        </aside>

        <div className="min-h-screen min-w-0 flex-1">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[var(--border)] bg-[var(--surface)] px-4 lg:hidden">
            <div className="flex items-center gap-1">
              <p className="text-base font-semibold text-[var(--text-primary)]">PathFinder</p>
              <span className="h-2 w-2 rounded-full bg-[var(--accent)]" />
            </div>
            <p className="text-sm font-medium text-[var(--text-secondary)]">{currentPageLabel}</p>
          </header>
          <main className="min-h-screen min-w-0 px-4 pb-28 pt-6 md:px-6 lg:px-8">{children}</main>
        </div>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border)] bg-[var(--surface)] px-1.5 pb-[calc(env(safe-area-inset-bottom)+8px)] pt-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex min-h-11 flex-col items-center justify-center rounded-md px-1 py-1.5 text-[10px] transition-all duration-150",
                  active
                    ? "text-[var(--accent)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]",
                )}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                <span className="max-w-full truncate">{item.mobileLabel}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
