"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookText, Compass, PanelLeft, UserRound, CalendarDays } from "lucide-react";
import { useApp } from "@/context/app-context";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/profile", label: "Profile", icon: UserRound },
  { href: "/discover", label: "Discover", icon: Compass },
  { href: "/planner", label: "Planner", icon: CalendarDays },
  { href: "/essay-review", label: "Essay Review", icon: BookText },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { profile } = useApp();
  const displayName = profile.fullName?.trim() || "Guest";

  return (
    <div className="min-h-screen bg-[#FAFAFA]">
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-0 hidden h-screen w-[240px] shrink-0 border-r border-zinc-200 bg-white p-4 lg:flex lg:flex-col">
          <div className="mb-8 flex items-center gap-2">
            <div className="rounded-md bg-indigo-500 p-2 text-white">
              <PanelLeft className="h-4 w-4" />
            </div>
            <div>
              <p className="font-semibold text-zinc-900">PathFinder</p>
              <p className="text-xs text-zinc-500">Scholarship Manager</p>
            </div>
          </div>
          <nav className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "flex items-center gap-3 rounded-full px-3 py-2 text-sm transition",
                    active ? "bg-indigo-100 text-indigo-700" : "text-zinc-600 hover:bg-zinc-100",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="mt-auto rounded-lg border border-zinc-200 p-3 text-sm shadow-sm">
            <p className="font-medium text-zinc-800">{displayName}</p>
            <p className="text-xs text-zinc-500">Free plan</p>
          </div>
        </aside>

        <main className="min-h-screen flex-1 px-4 pb-24 pt-6 md:px-6 lg:px-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-zinc-200 bg-white/95 p-2 backdrop-blur lg:hidden">
        <div className="grid grid-cols-4 gap-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex flex-col items-center rounded-md px-2 py-1.5 text-[11px]",
                  active ? "bg-indigo-100 text-indigo-700" : "text-zinc-600",
                )}
              >
                <Icon className="mb-0.5 h-4 w-4" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
