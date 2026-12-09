"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { SpotifyPayload } from "./types";

const POLL_INTERVAL_MS = 30_000;
const VISIBILITY_COOLDOWN_MS = 10_000;

export function useSpotify() {
  const [data, setData] = useState<SpotifyPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const lastFetchRef = useRef(0);

  const fetchSnapshot = useCallback(async () => {
    try {
      const res = await fetch("/api/spotify", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as SpotifyPayload;
      lastFetchRef.current = Date.now();
      setData(json);
    } catch {
      /* Network hiccup — keep the last known snapshot. */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchSnapshot();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchSnapshot();
      }
    }, POLL_INTERVAL_MS);

    const onVisibility = () => {
      if (
        document.visibilityState === "visible" &&
        Date.now() - lastFetchRef.current >= VISIBILITY_COOLDOWN_MS
      ) {
        void fetchSnapshot();
      }
    };

    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [fetchSnapshot]);

  return { data, loading, refresh: fetchSnapshot };
}
