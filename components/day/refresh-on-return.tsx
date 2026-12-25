"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

/**
 * An installed app can stay open for days. Coming back to it loads the current
 * day, along with anything changed on another device.
 */
export function RefreshOnReturn() {
  const router = useRouter();
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [router]);
  return null;
}
