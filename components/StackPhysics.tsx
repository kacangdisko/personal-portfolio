"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { stack } from "@/content/experience";

interface ToolMeta {
  name: string;
  group: string;
  note: string;
  core: boolean;
}

interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  va: number;
  w: number;
  h: number;
  mass: number;
}

const CORE_TOOLS = new Set(["Python", "PyTorch", "TypeScript", "React", "FastAPI"]);

const TOOL_NOTES: Record<string, string> = {
  Python: "Primary language across ML research, data pipelines, and FastAPI backends.",
  SQL: "Relational queries and Supabase data modeling.",
  C: "Systems programming fundamentals and data structures.",
  Java: "Object-oriented software engineering and algorithms.",
  JavaScript: "Interactive web scripting and browser tooling.",
  TypeScript: "Type-safe React, Next.js, and frontend architecture.",
  PyTorch: "ViT medical imaging experiments and seq2seq model training.",
  TensorFlow: "Deep learning prototyping and model exploration.",
  Transformers: "Fine-tuning and benchmarking T5, FLAN-T5, and BART models.",
  "LoRA / PEFT": "Parameter-efficient ViT adaptation for low-data medical imaging (ICISS 2026).",
  "Multimodal AI": "Exploring vision-language models and applied intelligent systems.",
  "time-series forecasting":
    "Forecasting 1.34M Indonesian food prices across LightGBM, Chronos-2, TimesFM, and Moirai (NADI).",
  "seq2seq fine-tuning": "Generational style transfer across a 24,885-pair parallel corpus.",
  Excel: "Spreadsheet analysis, data cleaning, and structured reporting.",
  "Power BI": "Interactive business intelligence dashboards and visual data exploration.",
  Tableau: "Data visualisation and analytical dashboard storytelling.",
  pandas: "Data wrangling, food price pipelines (NADI), and geospatial flood scoring (BanSos).",
  FastAPI: "Coordinate-level flood risk scoring API powering BanSos.",
  Docker: "Containerised deployments and reproducible environments for BanSos with CI/CD.",
  Streamlit:
    "Interactive NADI forecasting dashboard with regional spillover analysis and Gemini text-to-SQL.",
  Git: "Version control, team workflows, and GitHub Actions CI/CD.",
  React: "Interactive web apps including BanSos, BurnoutCheck, and this portfolio.",
  "Tailwind CSS": "Rapid UI styling and dynamic state layouts for BurnoutCheck.",
  Figma: "Interface exploration, layout systems, and product prototyping.",
};

const GRAVITY = 1050;
const WALL_PAD = 8;
const MAX_THROW = 1350;
const DRAG_THRESHOLD = 5;

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}

/** Approximates a rotated pill capsule with 3 circles along its local X axis. */
function capsuleCircles(b: Body): Array<{ cx: number; cy: number; r: number }> {
  const r = b.h * 0.5;
  const span = Math.max(0, b.w * 0.5 - r);
  const cos = Math.cos(b.a);
  const sin = Math.sin(b.a);
  if (span < 4) {
    return [{ cx: b.x, cy: b.y, r }];
  }
  return [
    { cx: b.x - span * cos, cy: b.y - span * sin, r },
    { cx: b.x, cy: b.y, r },
    { cx: b.x + span * cos, cy: b.y + span * sin, r },
  ];
}

export default function StackPhysics() {
  const tools = useMemo<ToolMeta[]>(() => {
    const list: ToolMeta[] = [];
    for (const g of stack) {
      if (g.display === "text") continue;
      for (const name of g.items) {
        list.push({
          name,
          group: g.group,
          note: TOOL_NOTES[name] ?? `Used in ${g.group.toLowerCase()} workflows.`,
          core: CORE_TOOLS.has(name),
        });
      }
    }
    return list;
  }, []);

  const spoken = useMemo(
    () =>
      stack
        .filter((g) => g.display === "text")
        .flatMap((g) => g.items)
        .map((raw) => {
          const m = raw.match(/^(.+?)\s*\((.+)\)$/);
          return m ? { name: m[1], level: m[2] } : { name: raw, level: "" };
        }),
    [],
  );

  const [mode, setMode] = useState<"gravity" | "zerog">("gravity");
  const [selectedIndex, setSelectedIndex] = useState(() => {
    const idx = tools.findIndex((t) => t.name === "PyTorch");
    return idx >= 0 ? idx : 0;
  });
  const [reducedMotion, setReducedMotion] = useState(false);

  const arenaRef = useRef<HTMLDivElement>(null);
  const pillRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const bodiesRef = useRef<Body[]>([]);
  const modeRef = useRef<"gravity" | "zerog">("gravity");
  const dragRef = useRef<{
    idx: number;
    offX: number;
    offY: number;
    targetX: number;
    targetY: number;
    startClientX: number;
    startClientY: number;
    moved: boolean;
    vx: number;
    vy: number;
    lastTime: number;
  } | null>(null);

  modeRef.current = mode;

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* Give capsules a gentle kick when switching into Zero-G. */
  const switchMode = useCallback((next: "gravity" | "zerog") => {
    setMode(next);
    const bodies = bodiesRef.current;
    if (next === "zerog") {
      for (const b of bodies) {
        b.vx += (Math.random() - 0.5) * 180;
        b.vy -= 80 + Math.random() * 140;
        b.va += (Math.random() - 0.5) * 1.4;
      }
    } else {
      for (const b of bodies) {
        b.vx *= 0.6;
        b.vy += 40;
      }
    }
  }, []);

  const shake = useCallback(() => {
    const bodies = bodiesRef.current;
    const isZero = modeRef.current === "zerog";
    for (const b of bodies) {
      b.vx += (Math.random() - 0.5) * (isZero ? 360 : 480);
      b.vy += isZero ? (Math.random() - 0.5) * 320 : -(360 + Math.random() * 340);
      b.va += (Math.random() - 0.5) * 3.4;
    }
  }, []);

  /* Main 2D capsule physics loop */
  useEffect(() => {
    if (reducedMotion) return;
    const arena = arenaRef.current;
    if (!arena) return;

    const initBodies = () => {
      const aw = arena.clientWidth || 620;
      const ah = arena.clientHeight || 330;
      const cols = Math.max(3, Math.floor((aw - 32) / 135));
      const rows = Math.ceil(tools.length / cols);
      const rowStep = Math.min(48, Math.max(34, (ah - 64) / Math.max(1, rows - 1)));

      bodiesRef.current = tools.map((tool, i) => {
        const el = pillRefs.current[i];
        const w = el ? el.offsetWidth : 96;
        const h = el ? el.offsetHeight : 36;
        const col = i % cols;
        const row = Math.floor(i / cols);
        const cellW = (aw - 40) / cols;
        const x = clamp(
          20 + col * cellW + cellW * 0.5 + (Math.random() - 0.5) * 18,
          w * 0.5 + WALL_PAD,
          aw - w * 0.5 - WALL_PAD,
        );
        const y = clamp(
          30 + row * rowStep + (Math.random() - 0.5) * 10,
          h * 0.5 + WALL_PAD,
          ah - h * 0.5 - WALL_PAD,
        );
        return {
          x,
          y,
          vx: (Math.random() - 0.5) * 60,
          vy: (Math.random() - 0.5) * 30,
          a: (Math.random() - 0.5) * 0.24,
          va: (Math.random() - 0.5) * 0.6,
          w,
          h,
          mass: tool.core ? 1.35 : 1,
        };
      });
    };

    initBodies();

    const ro = new ResizeObserver(() => {
      const aw = arena.clientWidth;
      const ah = arena.clientHeight;
      if (!aw || !ah) return;
      for (let i = 0; i < bodiesRef.current.length; i++) {
        const b = bodiesRef.current[i];
        const el = pillRefs.current[i];
        if (el) {
          b.w = el.offsetWidth;
          b.h = el.offsetHeight;
        }
        b.x = clamp(b.x, b.w * 0.5 + WALL_PAD, aw - b.w * 0.5 - WALL_PAD);
        b.y = clamp(b.y, b.h * 0.5 + WALL_PAD, ah - b.h * 0.5 - WALL_PAD);
      }
    });
    ro.observe(arena);

    let frame = 0;
    let last = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.004, (now - last) / 1000));
      last = now;

      const aw = arena.clientWidth;
      const ah = arena.clientHeight;
      const bodies = bodiesRef.current;
      const drag = dragRef.current;
      const isZero = modeRef.current === "zerog";

      // 1. Integrate forces & velocities
      for (let i = 0; i < bodies.length; i++) {
        const b = bodies[i];
        if (drag && drag.idx === i && drag.moved) {
          const prevX = b.x;
          const prevY = b.y;
          b.x += (drag.targetX - b.x) * 0.48;
          b.y += (drag.targetY - b.y) * 0.48;
          b.vx = (b.x - prevX) / dt;
          b.vy = (b.y - prevY) / dt;
          b.a *= 0.85;
          b.va = 0;
          continue;
        }

        if (!isZero) {
          b.vy += GRAVITY * dt;
          b.vx *= 0.992;
          b.vy *= 0.996;
          // Gentle restoring torque so resting labels stay readable
          b.va += -b.a * 4.2 * dt;
          b.va *= 0.91;
        } else {
          // Subtle cosmic drift in Zero-G so capsules never completely freeze
          b.vx *= 0.996;
          b.vy *= 0.996;
          b.va *= 0.985;
          const speed = Math.hypot(b.vx, b.vy);
          if (speed < 18) {
            const ang = (i * 2.39996 + now * 0.0004) % (Math.PI * 2);
            b.vx += Math.cos(ang) * 14 * dt;
            b.vy += Math.sin(ang) * 14 * dt;
          }
        }

        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.a = clamp(b.a + b.va * dt, -0.52, 0.52);
      }

      // 2. Capsule-to-capsule & wall constraint solver (3 iterations for crisp stacking)
      const restitution = isZero ? 0.78 : 0.34;
      for (let iter = 0; iter < 3; iter++) {
        for (let i = 0; i < bodies.length; i++) {
          const a = bodies[i];
          const circlesA = capsuleCircles(a);
          const aHeld = drag !== null && drag.idx === i && drag.moved;

          for (let j = i + 1; j < bodies.length; j++) {
            const b = bodies[j];
            // Fast AABB reject
            const maxSpan = (a.w + b.w) * 0.55;
            if (Math.abs(a.x - b.x) > maxSpan || Math.abs(a.y - b.y) > maxSpan) continue;

            const circlesB = capsuleCircles(b);
            const bHeld = drag !== null && drag.idx === j && drag.moved;

            for (const ca of circlesA) {
              for (const cb of circlesB) {
                const dx = cb.cx - ca.cx;
                const dy = cb.cy - ca.cy;
                const minDist = ca.r + cb.r + 3;
                const distSq = dx * dx + dy * dy;
                if (distSq >= minDist * minDist || distSq === 0) continue;

                const dist = Math.sqrt(distSq);
                const nx = dx / dist;
                const ny = dy / dist;
                const overlap = minDist - dist;

                const invA = aHeld ? 0 : 1 / a.mass;
                const invB = bHeld ? 0 : 1 / b.mass;
                const invSum = invA + invB;
                if (invSum === 0) continue;

                const push = overlap * 0.72;
                a.x -= nx * push * (invA / invSum);
                a.y -= ny * push * (invA / invSum);
                b.x += nx * push * (invB / invSum);
                b.y += ny * push * (invB / invSum);

                const rvx = b.vx - a.vx;
                const rvy = b.vy - a.vy;
                const velAlongNormal = rvx * nx + rvy * ny;
                if (velAlongNormal < 0) {
                  const jImp = (-(1 + restitution) * velAlongNormal) / invSum;
                  a.vx -= jImp * nx * invA;
                  a.vy -= jImp * ny * invA;
                  b.vx += jImp * nx * invB;
                  b.vy += jImp * ny * invB;

                  // Subtle spin on glancing hits
                  const crossA = (ca.cx - a.x) * ny - (ca.cy - a.y) * nx;
                  const crossB = (cb.cx - b.x) * ny - (cb.cy - b.y) * nx;
                  if (!aHeld) a.va -= crossA * jImp * 0.00004;
                  if (!bHeld) b.va += crossB * jImp * 0.00004;
                }
              }
            }
          }
        }

        // Wall bounds
        for (let i = 0; i < bodies.length; i++) {
          const b = bodies[i];
          const cos = Math.abs(Math.cos(b.a));
          const sin = Math.abs(Math.sin(b.a));
          const halfW = (b.w * cos + b.h * sin) * 0.5;
          const halfH = (b.w * sin + b.h * cos) * 0.5;

          const minX = halfW + WALL_PAD;
          const maxX = aw - halfW - WALL_PAD;
          const minY = halfH + WALL_PAD;
          const maxY = ah - halfH - WALL_PAD;

          if (b.x < minX) {
            b.x = minX;
            b.vx = Math.abs(b.vx) * restitution;
          } else if (b.x > maxX) {
            b.x = maxX;
            b.vx = -Math.abs(b.vx) * restitution;
          }

          if (b.y < minY) {
            b.y = minY;
            b.vy = Math.abs(b.vy) * restitution;
          } else if (b.y > maxY) {
            b.y = maxY;
            b.vy = -Math.abs(b.vy) * restitution;
            if (!isZero) {
              b.vx *= 0.86;
              b.va *= 0.8;
            }
          }
        }
      }

      // 3. Paint transforms directly (zero React re-renders per frame)
      for (let i = 0; i < bodies.length; i++) {
        const el = pillRefs.current[i];
        const b = bodies[i];
        if (!el) continue;
        el.style.transform = `translate3d(${(b.x - b.w * 0.5).toFixed(1)}px, ${(
          b.y -
          b.h * 0.5
        ).toFixed(1)}px, 0) rotate(${b.a.toFixed(3)}rad)`;
      }

      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [reducedMotion, tools]);

  const onPillPointerDown = (idx: number, e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;
    if (reducedMotion) {
      setSelectedIndex(idx);
      return;
    }

    const arena = arenaRef.current;
    const body = bodiesRef.current[idx];
    if (!arena || !body) return;

    const arenaBox = arena.getBoundingClientRect();
    const px = e.clientX - arenaBox.left;
    const py = e.clientY - arenaBox.top;

    dragRef.current = {
      idx,
      offX: body.x - px,
      offY: body.y - py,
      targetX: body.x,
      targetY: body.y,
      startClientX: e.clientX,
      startClientY: e.clientY,
      moved: false,
      vx: 0,
      vy: 0,
      lastTime: performance.now(),
    };

    const el = e.currentTarget;
    el.setPointerCapture(e.pointerId);
    setSelectedIndex(idx);

    const onMove = (ev: PointerEvent) => {
      const d = dragRef.current;
      if (!d) return;

      const dist = Math.hypot(ev.clientX - d.startClientX, ev.clientY - d.startClientY);
      if (!d.moved && dist > DRAG_THRESHOLD) {
        d.moved = true;
        el.classList.add("is-grabbed");
      }
      if (!d.moved) return;

      const box = arena.getBoundingClientRect();
      const nx = clamp(
        ev.clientX - box.left + d.offX,
        body.w * 0.5 + WALL_PAD,
        box.width - body.w * 0.5 - WALL_PAD,
      );
      const ny = clamp(
        ev.clientY - box.top + d.offY,
        body.h * 0.5 + WALL_PAD,
        box.height - body.h * 0.5 - WALL_PAD,
      );

      const now = performance.now();
      const dt = Math.max(0.008, (now - d.lastTime) / 1000);
      const instVx = (nx - d.targetX) / dt;
      const instVy = (ny - d.targetY) / dt;
      d.vx = d.vx * 0.45 + instVx * 0.55;
      d.vy = d.vy * 0.45 + instVy * 0.55;
      d.targetX = nx;
      d.targetY = ny;
      d.lastTime = now;
    };

    const onUp = () => {
      el.classList.remove("is-grabbed");
      const d = dragRef.current;
      if (d && d.moved) {
        body.vx = clamp(d.vx, -MAX_THROW, MAX_THROW);
        body.vy = clamp(d.vy, -MAX_THROW, MAX_THROW);
        body.va = clamp(d.vx * 0.0022, -2.5, 2.5);
      }
      dragRef.current = null;
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };

    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
    e.preventDefault();
  };

  const selected = tools[selectedIndex] ?? tools[0];

  return (
    <div className="view-stack">
      <header className="stack-phys-head">
        <div>
          <h2>What I reach for</h2>
          <p className="view-sub">
            {reducedMotion ? "Click any tool to inspect it." : "Drag, toss, or click a capsule."}
          </p>
        </div>

        {!reducedMotion && (
          <div className="stack-controls">
            <div className="seg-toggle" role="group" aria-label="Physics mode">
              <button
                type="button"
                className={mode === "gravity" ? "is-active" : undefined}
                aria-pressed={mode === "gravity"}
                onClick={() => switchMode("gravity")}
              >
                Gravity
              </button>
              <button
                type="button"
                className={mode === "zerog" ? "is-active" : undefined}
                aria-pressed={mode === "zerog"}
                onClick={() => switchMode("zerog")}
              >
                Zero-G
              </button>
            </div>
            <button type="button" className="shake-btn" onClick={shake}>
              Shake
            </button>
          </div>
        )}
      </header>

      <div
        ref={arenaRef}
        className={`phys-arena${reducedMotion ? " is-static" : ""}`}
        aria-label="Interactive tech stack capsules"
      >
        <span className="arena-corner tl" aria-hidden="true" />
        <span className="arena-corner tr" aria-hidden="true" />
        <span className="arena-corner bl" aria-hidden="true" />
        <span className="arena-corner br" aria-hidden="true" />

        {tools.map((tool, i) => (
          <button
            key={tool.name}
            ref={(node) => {
              pillRefs.current[i] = node;
            }}
            type="button"
            className={`phys-pill${tool.core ? " is-core" : ""}${
              i === selectedIndex ? " is-selected" : ""
            }`}
            onPointerDown={(e) => onPillPointerDown(i, e)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                setSelectedIndex(i);
              }
            }}
          >
            {tool.name}
          </button>
        ))}
      </div>

      <div className="glass-card phys-readout">
        <div className="phys-readout-top">
          <span className="phys-readout-name">{selected.name}</span>
          <span className="meta-pill">{selected.group}</span>
        </div>
        <p className="phys-readout-note">{selected.note}</p>
      </div>

      {spoken.length > 0 && (
        <div className="glass-card phys-spoken-card">
          <span className="phys-spoken-title">Spoken languages</span>
          <div className="phys-spoken">
            {spoken.map((lang) => (
              <span className="lang-pill" key={lang.name}>
                <span className="lang-name">{lang.name}</span>
                {lang.level && <span className="lang-level">{lang.level}</span>}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
