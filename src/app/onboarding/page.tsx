"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, Button, Input } from "@/components/ui";
import { cn } from "@/lib/utils";

type Mode = "login" | "signup";

export default function OnboardingPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");

  const title = useMemo(
    () => (mode === "login" ? "Welcome back" : "Create your account"),
    [mode],
  );

  const subtitle = useMemo(
    () =>
      mode === "login"
        ? "Log in to continue building your scholarship plan."
        : "Sign up to start finding opportunities tailored to you.",
    [mode],
  );

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");

    if (!email.trim() || !password.trim()) {
      setError("Email and password are required.");
      return;
    }

    if (mode === "signup") {
      if (!name.trim()) {
        setError("Full name is required.");
        return;
      }
      if (password.length < 6) {
        setError("Password must be at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }

    router.push("/profile");
  };

  const onModeChange = (nextMode: Mode) => {
    setMode(nextMode);
    setError("");
    setPassword("");
    setConfirmPassword("");
    if (nextMode === "login") {
      setName("");
    }
  };

  return (
    <main className="flex min-h-screen items-center justify-center bg-gradient-to-b from-indigo-50 to-white p-4">
      <Card className="w-full max-w-md rounded-2xl border-indigo-100 p-6 shadow-md">
        <div className="mb-5 flex rounded-lg bg-zinc-100 p-1">
          <button
            type="button"
            onClick={() => onModeChange("login")}
            className={cn(
              "h-9 flex-1 rounded-md text-sm font-medium transition",
              mode === "login"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-zinc-600 hover:text-zinc-800",
            )}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => onModeChange("signup")}
            className={cn(
              "h-9 flex-1 rounded-md text-sm font-medium transition",
              mode === "signup"
                ? "bg-white text-indigo-700 shadow-sm"
                : "text-zinc-600 hover:text-zinc-800",
            )}
          >
            Sign Up
          </button>
        </div>

        <h1 className="text-2xl font-semibold text-zinc-900">{title}</h1>
        <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>

        <form className="mt-6 space-y-3" onSubmit={onSubmit}>
          {mode === "signup" ? (
            <div className="space-y-1">
              <label htmlFor="name" className="block text-xs font-medium text-zinc-700">
                Full name
              </label>
              <Input
                id="name"
                name="name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="John Doe"
                autoComplete="name"
                required
              />
            </div>
          ) : null}

          <div className="space-y-1">
            <label htmlFor="email" className="block text-xs font-medium text-zinc-700">
              Email address
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              autoComplete="email"
              required
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="password" className="block text-xs font-medium text-zinc-700">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === "login" ? "Enter your password" : "At least 6 characters"}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              required
              minLength={mode === "signup" ? 6 : undefined}
            />
          </div>

          {mode === "signup" ? (
            <div className="space-y-1">
              <label htmlFor="confirm-password" className="block text-xs font-medium text-zinc-700">
                Confirm password
              </label>
              <Input
                id="confirm-password"
                name="confirm-password"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                required
                minLength={6}
              />
            </div>
          ) : null}

          {error ? (
            <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-600">
              {error}
            </p>
          ) : null}

          <Button type="submit" className="h-10 w-full">
            {mode === "login" ? "Login" : "Create Account"}
          </Button>
        </form>

        <button
          type="button"
          onClick={() => router.push("/profile")}
          className="mt-3 w-full text-center text-xs text-zinc-500 underline-offset-2 hover:text-zinc-700 hover:underline"
        >
          Continue as guest
        </button>

        <p className="mt-4 text-center text-[11px] text-zinc-400">
          Social login is not enabled in this MVP.
        </p>
      </Card>
    </main>
  );
}
