"use client";

import { useEffect, useRef, useState } from "react";
import {
  slotToXY,
  WIDGET_EXPANDED_MAX_H,
  WIDGET_W,
  xyToNearestSlot,
  type Slot,
  type WidgetGrid,
} from "@/lib/widgetGrid";
import type { SpotifyPayload } from "@/lib/types";

const MOBILE = 860;
const DRAG_THRESHOLD = 5;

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
  data: SpotifyPayload | null;
  slot: Slot;
  topY: number;
  grid: WidgetGrid;
  expanded: boolean;
  onToggleExpanded: () => void;
  onCollapse: () => void;
  onCommitSlot: (next: Slot) => void;
  onHeightChange?: (height: number) => void;
}

export default function SpotifyWidget({
  data,
  slot,
  topY,
  grid,
  expanded,
  onToggleExpanded,
  onCollapse,
  onCommitSlot,
  onHeightChange,
}: Props) {
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const ref = useRef<HTMLElement>(null);

  const track = data?.configured ? data.track : null;

  /* Report live height (both collapsed and expanded) so PhotoWidget below keeps a 16px gap. */
  useEffect(() => {
    if (drag || !onHeightChange) return;
    const el = ref.current;
    if (!el) return;
    const report = () => {
      if (el.offsetHeight > 0) onHeightChange(el.offsetHeight);
    };
    report();
    const ro = new ResizeObserver(report);
    ro.observe(el);
    return () => ro.disconnect();
  }, [expanded, drag, onHeightChange, track?.id, data?.isPlaying, data?.recent.length]);

  /* Tick once per second while live so the progress bar glides smoothly. */
  useEffect(() => {
    if (!data?.isPlaying || typeof data.progressMs !== "number") return;
    setNow(Date.now());
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, [data?.isPlaying, data?.progressMs, data?.fetchedAt]);

  /* Collapse on outside click or Escape when expanded. */
  useEffect(() => {
    if (!expanded) return;

    const onPointerDown = (e: PointerEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      onCollapse();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      e.stopImmediatePropagation();
      onCollapse();
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown, true);
    };
  }, [expanded, onCollapse]);

  if (!data?.configured || !track) return null;

  const statusText = data.isPlaying
    ? "Currently listening to"
    : track.playedAt
      ? `Last listened ${formatPlayedAgo(track.playedAt)}`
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
  const hasRecent = data.recent.length > 0;

  /* Distinguish a click (toggle expand) from a drag (> 5px movement). */
  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest("a")) return;

    if (window.innerWidth <= MOBILE) {
      if (hasRecent) onToggleExpanded();
      return;
    }

    const el = ref.current;
    const stage = el?.parentElement;
    if (!el || !stage) return;

    const stageBox = stage.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const startX = e.clientX;
    const startY = e.clientY;
    const offX = e.clientX - box.left;
    const offY = e.clientY - box.top;
    let dragged = false;

    const move = (ev: PointerEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!dragged && Math.hypot(dx, dy) <= DRAG_THRESHOLD) return;

      if (!dragged) {
        dragged = true;
        if (expanded) onCollapse();
        document.body.style.userSelect = "none";
      }

      setDrag({
        x: Math.max(0, Math.min(ev.clientX - stageBox.left - offX, stageBox.width - WIDGET_W)),
        y: Math.max(
          0,
          Math.min(ev.clientY - stageBox.top - offY, stageBox.height - box.height),
        ),
      });
    };

    const up = (ev: PointerEvent) => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);
      document.body.style.userSelect = "";

      if (dragged) {
        const x = ev.clientX - stageBox.left - offX;
        const y = ev.clientY - stageBox.top - offY;
        onCommitSlot(xyToNearestSlot(x, y, grid));
        setDrag(null);
      } else if (hasRecent) {
        onToggleExpanded();
      }
    };

    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if ((e.target as HTMLElement).closest("a")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      if (hasRecent) onToggleExpanded();
    }
  };

  const pos = slotToXY(slot, grid);
  const left = drag ? drag.x : pos.x;
  const top = drag ? drag.y : topY;

  return (
    <section
      ref={ref}
      className={`spotify-widget${expanded ? " is-expanded" : ""}${
        drag ? " is-dragging" : ""
      }`}
      style={{
        left,
        top,
        width: WIDGET_W,
        maxHeight: expanded ? WIDGET_EXPANDED_MAX_H : undefined,
      }}
      tabIndex={hasRecent ? 0 : undefined}
      role={hasRecent ? "button" : undefined}
      aria-expanded={hasRecent ? expanded : undefined}
      aria-label={`${statusText} ${track.name} by ${track.artist}`}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
    >
      <div className="sp-head">
        <span className="sp-status-row">
          {data.isPlaying && (
            <span className="sp-eq" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          )}
          <span className="sp-status">{statusText}</span>
        </span>

        <span className="sp-head-right">
          {hasRecent && (
            <span className={`sp-chev${expanded ? " is-open" : ""}`} aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path d="M6 9l6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          )}
          <a
            className="sp-ext"
            href={track.url}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Open ${track.name} by ${track.artist} in Spotify`}
            title="Open in Spotify"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="currentColor"
                d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.58 14.42a.62.62 0 0 1-.85.21c-2.34-1.43-5.29-1.75-8.76-.96a.62.62 0 1 1-.27-1.22c3.8-.87 7.06-.5 9.67 1.11.3.18.39.56.21.86zm1.22-2.72a.78.78 0 0 1-1.07.26c-2.68-1.65-6.77-2.12-9.94-1.16a.78.78 0 1 1-.45-1.5c3.62-1.1 8.13-.57 11.2 1.32.37.23.48.71.26 1.08zm.11-2.83C14.7 8.96 9.39 8.79 6.32 9.72a.94.94 0 1 1-.54-1.8c3.52-1.07 9.38-.86 13.08 1.34a.94.94 0 0 1-.95 1.61z"
              />
            </svg>
          </a>
        </span>
      </div>

      <div className="sp-now-top">
        <a
          className="sp-now-art"
          href={track.url}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Open ${track.name} by ${track.artist} on Spotify`}
        >
          {track.albumArt ? (
            // External Spotify CDN cover art.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={track.albumArt} alt={track.album || track.name} />
          ) : (
            <span className="sp-art-fallback" aria-hidden="true" />
          )}
        </a>
        <div className="sp-now-meta">
          <a
            className="sp-now-title"
            href={track.url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {track.name}
          </a>
          <span className="sp-now-artist">by {track.artist}</span>
          {!expanded && track.album && <span className="sp-now-album">{track.album}</span>}
        </div>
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

      {expanded && hasRecent && (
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
    </section>
  );
}
