"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { photos, PHOTO_INTERVAL } from "@/content/photos";
import {
  slotToXY,
  WIDGET_H,
  WIDGET_W,
  xyToNearestSlot,
  type Slot,
  type WidgetGrid,
} from "@/lib/widgetGrid";

const MOBILE = 860;

interface Props {
  slot: Slot;
  topY: number;
  grid: WidgetGrid;
  onCommitSlot: (next: Slot) => void;
}

export default function PhotoWidget({ slot, topY, grid, onCommitSlot }: Props) {
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState<{ x: number; y: number } | null>(null);
  const [hovering, setHovering] = useState(false);

  const ref = useRef<HTMLElement>(null);

  /* ── Slideshow. Paused while dragging or while the pointer is over it, so
        a visitor reading a caption is never interrupted. ── */
  useEffect(() => {
    if (photos.length < 2 || drag || hovering) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % photos.length), PHOTO_INTERVAL);
    return () => clearInterval(id);
  }, [drag, hovering]);

  /* ── Dragging, with a snap/swap on the shared desktop grid on release ── */
  const onPointerDown = (e: React.PointerEvent) => {
    if (window.innerWidth <= MOBILE || e.button !== 0) return;
    if ((e.target as HTMLElement).closest("button")) return;

    const el = ref.current;
    const stage = el?.parentElement;
    if (!el || !stage) return;

    const stageBox = stage.getBoundingClientRect();
    const box = el.getBoundingClientRect();
    const offX = e.clientX - box.left;
    const offY = e.clientY - box.top;

    const move = (ev: PointerEvent) => {
      setDrag({
        x: Math.max(0, Math.min(ev.clientX - stageBox.left - offX, stageBox.width - WIDGET_W)),
        y: Math.max(0, Math.min(ev.clientY - stageBox.top - offY, stageBox.height - WIDGET_H)),
      });
    };

    const up = (ev: PointerEvent) => {
      document.removeEventListener("pointermove", move);
      document.removeEventListener("pointerup", up);

      const x = ev.clientX - stageBox.left - offX;
      const y = ev.clientY - stageBox.top - offY;
      onCommitSlot(xyToNearestSlot(x, y, grid));
      setDrag(null);
      document.body.style.userSelect = "";
    };

    document.addEventListener("pointermove", move);
    document.addEventListener("pointerup", up);
    document.body.style.userSelect = "none";
    e.preventDefault();
  };

  const pos = slotToXY(slot, grid);
  const left = drag ? drag.x : pos.x;
  const top = drag ? drag.y : topY;
  const current = photos[index];

  return (
    <section
      ref={ref}
      className={`photo-widget${drag ? " is-dragging" : ""}`}
      style={{ left, top, width: WIDGET_W, height: WIDGET_H }}
      onPointerDown={onPointerDown}
      onMouseEnter={() => setHovering(true)}
      onMouseLeave={() => setHovering(false)}
      aria-label="Photos"
    >
      {photos.map((p, i) => (
        <div
          key={p.caption}
          className={`slide${i === index ? " is-current" : ""}`}
          aria-hidden={i !== index}
        >
          {p.src ? (
            <Image src={p.src} alt={p.alt} fill sizes="320px" quality={92} />
          ) : (
            <div className={`slide-placeholder tone-${i % 4}`}>
              <span>photo {i + 1}</span>
            </div>
          )}
        </div>
      ))}

      {photos.length > 1 && (
        <div className="photo-dots" role="tablist" aria-label="Choose photo">
          {photos.map((p, i) => (
            <button
              key={p.caption}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Photo ${i + 1}: ${p.caption}`}
              className={`photo-dot${i === index ? " is-active" : ""}`}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
      )}

      <div className="widget-caption">{current.caption}</div>
    </section>
  );
}
