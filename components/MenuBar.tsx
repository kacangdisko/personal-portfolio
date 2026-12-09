"use client";

import { useEffect, useState } from "react";
import { isSfxMuted, setSfxMuted } from "@/lib/sfx";

export default function MenuBar() {
  const [clock, setClock] = useState("");
  const [muted, setMuted] = useState(false);

  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setClock(
        `${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}  ` +
          d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      );
    };
    tick();
    const id = setInterval(tick, 20_000);
    return () => clearInterval(id);
  }, []);

  /* The stored preference only exists client-side, so it is read after mount
     rather than at initial render, the same way the clock avoids a hydration
     mismatch. */
  useEffect(() => setMuted(isSfxMuted()), []);

  const toggleMuted = () => {
    const next = !muted;
    setSfxMuted(next);
    setMuted(next);
  };

  return (
    <header className="menubar">
      <span className="mb-name">Dzaky&rsquo;s Space</span>
      <span className="mb-spacer" />
      <button
        type="button"
        className="mb-sfx"
        onClick={toggleMuted}
        aria-pressed={muted}
        aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
        title={muted ? "Sound off" : "Sound on"}
      >
        {muted ? (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M4.5 9.5a1 1 0 011-1h2.7l4.3-3.5a.8.8 0 011.3.6v12.8a.8.8 0 01-1.3.6L8.2 15.5H5.5a1 1 0 01-1-1v-5z"
              fill="currentColor"
              fillOpacity="0.18"
            />
            <path d="M16.8 9.8l3.7 4.4M20.5 9.8l-3.7 4.4" />
          </svg>
        ) : (
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path
              d="M4.5 9.5a1 1 0 011-1h2.7l4.3-3.5a.8.8 0 011.3.6v12.8a.8.8 0 01-1.3.6L8.2 15.5H5.5a1 1 0 01-1-1v-5z"
              fill="currentColor"
              fillOpacity="0.22"
            />
            <path d="M16.6 8.8a4.6 4.6 0 010 6.4" />
            <path d="M19 6.4a8 8 0 010 11.2" opacity="0.65" />
          </svg>
        )}
      </button>
      <span className="mb-clock" suppressHydrationWarning>
        {clock || "—"}
      </span>
    </header>
  );
}
