"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import MenuBar from "./MenuBar";
import AppWindow from "./AppWindow";
import Dock from "./Dock";
import MobileNav from "./MobileNav";
import MobileHero from "./MobileHero";
import MobileDesktopHint from "./MobileDesktopHint";
import PhotoWidget from "./PhotoWidget";
import SpotifyWidget from "./SpotifyWidget";
import SpotlightStage from "./SpotlightStage";
import OrbitalSky from "./OrbitalSky";
import NeuralSky from "./NeuralSky";
import { commandLookup } from "@/content/commands";
import { useSpotify } from "@/lib/useSpotify";
import {
  clampWidgetSlots,
  measureWidgetGrid,
  resolveExpandedLayout,
  sameSlot,
  type Slot,
  type WidgetGrid,
} from "@/lib/widgetGrid";
import type { RepoStats, ViewKey } from "@/lib/types";

const MOBILE = 860;
const MIN_W = 340;
const MIN_H = 220;

const INITIAL_GRID: WidgetGrid = {
  cols: 3,
  rows: 3,
  colStep: 336,
  rowStep: 196,
  stageWidth: 1200,
  stageHeight: 720,
};

export default function Desktop({ repoStats }: { repoStats: RepoStats }) {
  const [activeView, setActiveView] = useState<ViewKey | null>(null);
  const [cosmicFocus, setCosmicFocus] = useState(false);
  const [cosmicAnimating, setCosmicAnimating] = useState(false);
  const [spotifyExpanded, setSpotifyExpanded] = useState(false);
  const [spotifyHeight, setSpotifyHeight] = useState(124);
  const { data: spotify } = useSpotify();

  /* Shared desktop widget grid: PhotoWidget starts top-left (0, 0) and
     SpotifyWidget starts right below it (0, 1). */
  const [widgetGrid, setWidgetGrid] = useState<WidgetGrid>(INITIAL_GRID);
  const [widgetSlots, setWidgetSlots] = useState<{ photo: Slot; spotify: Slot }>({
    photo: { col: 0, row: 0 },
    spotify: { col: 0, row: 1 },
  });

  const stageRef = useRef<HTMLElement>(null);
  const cosmicTimerRef = useRef<number | null>(null);

  /* Mobile gets its own layout entirely: no spotlight bar, no orbital-sky/pulsar
     animation, and the dock becomes a section list. Starts false (matching SSR)
     and updates right after mount. */
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE}px)`);
    setIsMobile(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setIsMobile(e.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);

  /* Measure the shared desktop widget grid and keep both widgets inside bounds
     without ever overlapping on resize. */
  const measureGrid = useCallback(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const nextGrid = measureWidgetGrid(stage.clientWidth, stage.clientHeight);
    setWidgetGrid(nextGrid);
    setWidgetSlots((prev) => clampWidgetSlots(prev.photo, prev.spotify, nextGrid));
  }, []);

  useEffect(() => {
    measureGrid();
    window.addEventListener("resize", measureGrid);
    return () => window.removeEventListener("resize", measureGrid);
  }, [measureGrid]);

  const [hintVisible, setHintVisible] = useState(false);

  useEffect(() => {
    if (!isMobile || (!activeView && !hintVisible)) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobile, activeView, hintVisible]);

  const setCosmicMode = useCallback((active: boolean) => {
    const elements = Array.from(
      document.querySelectorAll<HTMLElement>(
        ".menubar, .photo-widget, .spotify-widget, .spotlight-stage, .win, .dock",
      ),
    );

    if (cosmicTimerRef.current) window.clearTimeout(cosmicTimerRef.current);

    const transitionMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? 40
      : 1120;

    if (active) {
      setSpotifyExpanded(false);
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      elements.forEach((element, index) => {
        const box = element.getBoundingClientRect();
        let x = 0;
        let y = 0;
        if (element.classList.contains("menubar")) {
          y = -box.bottom - 48;
        } else {
          const distances = [box.left, vw - box.right, box.top, vh - box.bottom];
          const nearest = distances.indexOf(Math.min(...distances));
          if (nearest === 0) x = -box.right - 48;
          if (nearest === 1) x = vw - box.left + 48;
          if (nearest === 2) y = -box.bottom - 48;
          if (nearest === 3) y = vh - box.top + 48;
        }
        element.style.setProperty("--cosmic-x", `${x}px`);
        element.style.setProperty("--cosmic-y", `${y}px`);
        element.style.setProperty("--cosmic-delay", `${index * 45}ms`);
      });
      setCosmicAnimating(true);
      setCosmicFocus(true);
      cosmicTimerRef.current = window.setTimeout(() => {
        setCosmicAnimating(false);
        for (const element of elements) {
          element.setAttribute("inert", "");
          element.setAttribute("aria-hidden", "true");
        }
      }, transitionMs);
      return;
    }

    for (const element of elements) {
      element.removeAttribute("inert");
      element.removeAttribute("aria-hidden");
    }
    setCosmicAnimating(true);
    setCosmicFocus(false);
    cosmicTimerRef.current = window.setTimeout(() => setCosmicAnimating(false), transitionMs);
  }, []);

  useEffect(
    () => () => {
      if (cosmicTimerRef.current) window.clearTimeout(cosmicTimerRef.current);
    },
    [],
  );

  const open = useCallback((view: ViewKey) => {
    setActiveView(view);
    history.replaceState(null, "", `#${view}`);
  }, []);

  const close = useCallback(() => {
    setActiveView(null);
    history.replaceState(null, "", window.location.pathname);
  }, []);

  /* A shared link like /#projects opens straight to that window. */
  useEffect(() => {
    const hash = window.location.hash.replace("#", "").toLowerCase();
    const hit = commandLookup[hash];
    if (hit?.view) {
      setActiveView(hit.view);
    }
  }, []);

  const onDockSelect = (view: ViewKey) => {
    if (activeView === view) close();
    else open(view);
  };

  /* Widget slot commit with automatic swap on collision. */
  const commitPhotoSlot = useCallback((next: Slot) => {
    setSpotifyExpanded(false);
    setWidgetSlots((prev) =>
      sameSlot(next, prev.spotify)
        ? { photo: next, spotify: prev.photo }
        : { photo: next, spotify: prev.spotify },
    );
  }, []);

  const commitSpotifySlot = useCallback((next: Slot) => {
    setWidgetSlots((prev) =>
      sameSlot(next, prev.photo)
        ? { photo: prev.spotify, spotify: next }
        : { photo: prev.photo, spotify: next },
    );
  }, []);

  const toggleSpotifyExpanded = useCallback(() => setSpotifyExpanded((v) => !v), []);
  const collapseSpotify = useCallback(() => setSpotifyExpanded(false), []);
  const expandSpotify = useCallback(() => setSpotifyExpanded(true), []);

  /* ── Dragging and resizing windows ──────────────────────────────────── */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    const onPointerDown = (e: PointerEvent) => {
      if (window.innerWidth <= MOBILE || e.button !== 0) return;

      const target = e.target as HTMLElement;
      const handle = target.closest<HTMLElement>("[data-resize]");
      const bar = target.closest<HTMLElement>("[data-drag]");
      if (!handle && (!bar || target.closest(".light"))) return;

      const win = (handle ?? bar)!.closest<HTMLElement>(".win");
      if (!win) return;

      const stageBox = stage.getBoundingClientRect();
      const box = win.getBoundingClientRect();
      const dockBox = document.querySelector<HTMLElement>(".dock")?.getBoundingClientRect();
      const dockBounds = dockBox
        ? {
            left: dockBox.left - stageBox.left,
            right: dockBox.right - stageBox.left,
            top: dockBox.top - stageBox.top,
            bottom: dockBox.bottom - stageBox.top,
          }
        : null;

      const startL = box.left - stageBox.left;
      const startT = box.top - stageBox.top;
      const startW = box.width;
      const startH = box.height;

      win.style.left = `${startL}px`;
      win.style.top = `${startT}px`;
      win.style.width = `${startW}px`;
      win.style.height = `${startH}px`;
      win.style.right = "auto";
      win.style.bottom = "auto";

      const startX = e.clientX;
      const startY = e.clientY;
      const dir = handle?.dataset.resize ?? null;

      const move = (ev: PointerEvent) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        if (!dir) {
          const x = Math.max(0, Math.min(startL + dx, stageBox.width - startW));
          let y = Math.max(0, Math.min(startT + dy, stageBox.height - startH));
          const hitsDock =
            dockBounds &&
            x < dockBounds.right &&
            x + startW > dockBounds.left &&
            y < dockBounds.bottom &&
            y + startH > dockBounds.top;
          if (hitsDock) y = Math.max(0, dockBounds.top - startH);
          win.style.left = `${x}px`;
          win.style.top = `${y}px`;
          return;
        }

        let w = startW;
        let h = startH;
        let l = startL;
        let t = startT;

        if (dir.includes("e")) w = startW + dx;
        if (dir.includes("s")) h = startH + dy;
        if (dir.includes("w")) {
          w = startW - dx;
          l = startL + dx;
        }
        if (dir.includes("n")) {
          h = startH - dy;
          t = startT + dy;
        }

        if (w < MIN_W) {
          if (dir.includes("w")) l = startL + (startW - MIN_W);
          w = MIN_W;
        }
        if (h < MIN_H) {
          if (dir.includes("n")) t = startT + (startH - MIN_H);
          h = MIN_H;
        }

        if (l < 0) {
          w += l;
          l = 0;
        }
        if (t < 0) {
          h += t;
          t = 0;
        }
        if (l + w > stageBox.width) w = stageBox.width - l;
        if (t + h > stageBox.height) h = stageBox.height - t;

        const hitsDock =
          dockBounds &&
          l < dockBounds.right &&
          l + w > dockBounds.left &&
          t < dockBounds.bottom &&
          t + h > dockBounds.top;
        if (hitsDock) {
          h = Math.max(MIN_H, dockBounds.top - t);
          if (t + h > dockBounds.top) t = Math.max(0, dockBounds.top - h);
        }

        win.style.left = `${l}px`;
        win.style.top = `${t}px`;
        win.style.width = `${Math.max(MIN_W, w)}px`;
        win.style.height = `${Math.max(MIN_H, h)}px`;
      };

      const up = () => {
        document.removeEventListener("pointermove", move);
        document.removeEventListener("pointerup", up);
        document.body.style.userSelect = "";
      };

      document.addEventListener("pointermove", move);
      document.addEventListener("pointerup", up);
      document.body.style.userSelect = "none";
      e.preventDefault();
    };

    stage.addEventListener("pointerdown", onPointerDown);
    return () => stage.removeEventListener("pointerdown", onPointerDown);
  }, []);

  const { effectivePhotoSlot, spotifyTopY, photoTopY } = resolveExpandedLayout(
    widgetSlots.photo,
    widgetSlots.spotify,
    spotifyExpanded,
    widgetGrid,
    spotifyHeight,
  );

  return (
    <div
      className={`desk${cosmicFocus ? " is-cosmic-focus" : ""}${
        cosmicAnimating ? " is-cosmic-animating" : ""
      }`}
    >
      <div className="wallpaper" aria-hidden="true">
        {isMobile && <NeuralSky paused={!!activeView} />}
      </div>
      {!isMobile && <OrbitalSky onCosmicFocus={setCosmicMode} />}

      <MenuBar />

      {isMobile && <MobileDesktopHint onVisibleChange={setHintVisible} />}

      <main className="stage" ref={stageRef}>
        <PhotoWidget
          slot={effectivePhotoSlot}
          topY={photoTopY}
          grid={widgetGrid}
          onCommitSlot={commitPhotoSlot}
        />

        <SpotifyWidget
          data={spotify}
          slot={widgetSlots.spotify}
          topY={spotifyTopY}
          grid={widgetGrid}
          expanded={spotifyExpanded}
          onToggleExpanded={toggleSpotifyExpanded}
          onCollapse={collapseSpotify}
          onCommitSlot={commitSpotifySlot}
          onHeightChange={setSpotifyHeight}
        />

        {isMobile ? (
          <>
            <MobileHero onOpen={open} />
            <MobileNav onSelect={onDockSelect} />
          </>
        ) : (
          <SpotlightStage
            hidden={Boolean(activeView)}
            spotify={spotify}
            onOpenView={open}
            onExpandSpotify={expandSpotify}
          />
        )}

        {activeView && (
          <AppWindow
            view={activeView}
            repoStats={repoStats}
            isActive
            onFocus={() => {}}
            onClose={close}
            onNavigate={open}
          />
        )}
      </main>

      {!isMobile && <Dock activeView={activeView} onSelect={onDockSelect} />}
    </div>
  );
}
