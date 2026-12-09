"use client";

import { useEffect, useRef, useState } from "react";
import { isSfxMuted, setSfxMuted } from "@/lib/sfx";
import type { SpotifyPayload } from "@/lib/types";
import SpotifyPopover from "./SpotifyPopover";

interface Props {
  spotify: SpotifyPayload | null;
  spotifyOpen: boolean;
  onToggleSpotify: () => void;
  onCloseSpotify: () => void;
}

export default function MenuBar({
  spotify,
  spotifyOpen,
  onToggleSpotify,
  onCloseSpotify,
}: Props) {
  const [clock, setClock] = useState("");
  const [muted, setMuted] = useState(false);
  const pillRef = useRef<HTMLButtonElement>(null);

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

  const track = spotify?.track ?? null;

  return (
    <>
      <header className="menubar">
        <span className="mb-name">Dzaky&rsquo;s Space</span>
        <span className="mb-spacer" />
        {spotify?.configured && track && (
          <div className="mb-spotify-wrap">
            <button
              ref={pillRef}
              type="button"
              className={`mb-spotify${spotify.isPlaying ? " is-live" : ""}${
                spotifyOpen ? " is-open" : ""
              }`}
              onClick={onToggleSpotify}
              aria-expanded={spotifyOpen}
              aria-haspopup="dialog"
              aria-label={
                spotify.isPlaying
                  ? `Currently listening to ${track.name} by ${track.artist}`
                  : `Last listened to ${track.name} by ${track.artist}`
              }
            >
              {spotify.isPlaying ? (
                <span className="mb-eq" aria-hidden="true">
                  <i />
                  <i />
                  <i />
                </span>
              ) : (
                <svg className="mb-spotify-ico" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.85.21c-2.34-1.43-5.29-1.75-8.76-.96a.62.62 0 1 1-.27-1.22c3.8-.87 7.06-.5 9.67 1.11.3.18.39.56.21.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.68-1.65-6.77-2.12-9.94-1.16a.78.78 0 1 1-.45-1.5c3.62-1.1 8.13-.57 11.2 1.32.37.23.48.71.26 1.08zm.11-2.83C14.7 8.96 9.39 8.79 6.32 9.72a.94.94 0 1 1-.54-1.8c3.52-1.07 9.38-.86 13.08 1.34a.94.94 0 0 1-.95 1.61z"
                  />
                </svg>
              )}
            </button>

            {!spotifyOpen && (
              <div className="mb-spotify-tip" role="tooltip">
                <span className="mb-tip-label">
                  {spotify.isPlaying ? "Currently listening to" : "Last listened to"}
                </span>
                <span className="mb-tip-song">
                  <strong>{track.name}</strong> by {track.artist}
                </span>
              </div>
            )}
          </div>
        )}
        <button
          type="button"
          className="mb-sfx"
          onClick={toggleMuted}
          aria-pressed={muted}
          aria-label={muted ? "Unmute sound effects" : "Mute sound effects"}
          title={muted ? "Sound off" : "Sound on"}
        >
          {muted ? (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M4 9v6h4l5 4V5L8 9H4z" strokeLinejoin="round" />
              <path d="M16.5 9.5l4 4M20.5 9.5l-4 4" strokeLinecap="round" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
              <path d="M4 9v6h4l5 4V5L8 9H4z" strokeLinejoin="round" />
              <path d="M16.2 8.8a4.5 4.5 0 010 6.4" strokeLinecap="round" />
              <path d="M18.6 6.4a8 8 0 010 11.2" strokeLinecap="round" />
            </svg>
          )}
        </button>
        <span className="mb-clock" suppressHydrationWarning>
          {clock || "—"}
        </span>
      </header>

      {spotify?.configured && track && (
        <SpotifyPopover
          data={spotify}
          open={spotifyOpen}
          onClose={onCloseSpotify}
          triggerRef={pillRef}
        />
      )}
    </>
  );
}
