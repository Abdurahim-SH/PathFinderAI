"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const PROFILE_KEY = "pathfinder.profile";

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const savedProfile = window.localStorage.getItem(PROFILE_KEY);
    if (savedProfile) {
      router.replace("/discover");
      return;
    }
    router.replace("/onboarding");
  }, [router]);

  return null;
}
