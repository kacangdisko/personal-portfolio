"use client";

import { useEffect, useRef, useState } from "react";
import type { SpotifyPayload } from "@/lib/types";

function formatDuration(ms: number): string {
  if (!ms || ms < 0) return "0:00";
  const totalSec = Math.floor(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

function formatPlayedAgo(iso?: string): string {
  if (!iso) return "";
  const diffMin = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60_000));
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.round(diffHr / 24)}d ago`;
}

interface Props {
  data: SpotifyPayload;
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
}

export default function SpotifyPopover({ data, open, onClose, triggerRef }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => Date.now());

  /* Close on outside click or Escape (capturing before AppWindow's Esc handler). */
  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) return;
      onClose();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onClose();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [open, onClose, triggerRef]);

  /* Tick once per second while open & live so the progress bar stays smooth. */
  useEffect(() => {
    if (!open || !data.isPlaying || typeof data.progressMs !== "number") return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [open, data.isPlaying, data.progressMs, data.fetchedAt]);

  const track = data.track;
  if (!open || !track) return null;

  const statusText = data.isPlaying
    ? "Currently listening to"
    : track.playedAt
      ? `Last listened · ${formatPlayedAgo(track.playedAt)}`
      : "Last listened to";

  const showProgress =
    data.isPlaying && typeof data.progressMs === "number" && track.durationMs > 0;
  const elapsedMs = showProgress
    ? Math.min(
        track.durationMs,
        Math.max(0, data.progressMs! + (now - new Date(data.fetchedAt).getTime())),
      )
    : 0;
  const progressPct = showProgress ? (elapsedMs / track.durationMs) * 100 : 0;

  return (
    <div
      ref={panelRef}
      className="spotify-popover"
      role="dialog"
      aria-label="Dzaky's Spotify"
    >
      <div className="sp-head">
        <span className="sp-status">{statusText}</span>

        <a
          className="sp-ext"
          href={track.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Open track in Spotify"
          title="Open in Spotify"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="currentColor"
              d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.85.21c-2.34-1.43-5.29-1.75-8.76-.96a.62.62 0 1 1-.27-1.22c3.8-.87 7.06-.5 9.67 1.11.3.18.39.56.21.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.68-1.65-6.77-2.12-9.94-1.16a.78.78 0 1 1-.45-1.5c3.62-1.1 8.13-.57 11.2 1.32.37.23.48.71.26 1.08zm.11-2.83C14.7 8.96 9.39 8.79 6.32 9.72a.94.94 0 1 1-.54-1.8c3.52-1.07 9.38-.86 13.08 1.34a.94.94 0 0 1-.95 1.61z"
            />
          </svg>
        </a>
      </div>

      <a
        className="sp-now-card"
        href={track.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Open ${track.name} by ${track.artist} on Spotify`}
      >
        <div className="sp-now-top">
          <span className="sp-now-art">
            {track.albumArt ? (
              // External Spotify CDN cover art.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={track.albumArt} alt={track.album || track.name} />
            ) : (
              <span className="sp-art-fallback" aria-hidden="true" />
            )}
          </span>
          <span className="sp-now-meta">
            <span className="sp-now-title">{track.name}</span>
            <span className="sp-now-artist">{track.artist}</span>
            {track.album && <span className="sp-now-album">{track.album}</span>}
          </span>
          <span className="sp-arrow" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </div>

        {showProgress && (
          <div className="sp-progress" aria-hidden="true">
            <div className="sp-progress-bar">
              <span className="sp-progress-fill" style={{ width: `${progressPct}%` }} />
            </div>
            <div className="sp-progress-times">
              <span>{formatDuration(elapsedMs)}</span>
              <span>{formatDuration(track.durationMs)}</span>
            </div>
          </div>
        )}
      </a>

      {data.recent.length > 0 && (
        <div className="sp-recent">
          <div className="sp-section-label">Recently played</div>
          <ul className="sp-list">
            {data.recent.map((item) => (
              <li key={item.id}>
                <a
                  className="sp-row"
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Open ${item.name} by ${item.artist} on Spotify`}
                >
                  <span className="sp-art">
                    {item.albumArt ? (
                      // Tiny external Spotify CDN cover art thumbnail.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={item.albumArt} alt="" loading="lazy" />
                    ) : (
                      <span className="sp-art-fallback" aria-hidden="true" />
                    )}
                  </span>
                  <span className="sp-meta">
                    <span className="sp-track">{item.name}</span>
                    <span className="sp-artist">{item.artist}</span>
                  </span>
                  <span className="sp-dur">{formatDuration(item.durationMs)}</span>
                  <span className="sp-play-ico" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="M7 17L17 7M9 7h8v8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
