"use client";

import { mobileOrder, viewTitles } from "@/content/commands";
import { projects } from "@/content/projects";
import { research } from "@/content/research";
import { experience, stack } from "@/content/experience";
import type { ViewKey } from "@/lib/types";
import { icons } from "./Icons";

interface Props {
  onSelect: (view: ViewKey) => void;
}

/** Concise sentence-case descriptions for each mobile section row. */
const blurbs: Record<ViewKey, string> = {
  about: "Who I am, what I study",
  projects: "Things I built",
  research: "Conference papers",
  experience: "Roles & activities",
  stack: "Languages & tools",
  contact: "Where to find me",
  resume: "Full formal version",
  help: "Keyboard & search shortcuts",
};

/** How many things each section holds, read from the content files so the
    numbers stay right as entries are added. Sections without a natural
    count show none. Spoken languages aren't counted as tools. */
const counts: Partial<Record<ViewKey, number>> = {
  projects: projects.length,
  research: research.length,
  experience: experience.length,
  stack: stack
    .filter((g) => g.display !== "text")
    .reduce((sum, g) => sum + g.items.length, 0),
};

/**
 * Mobile's replacement for the dock: an editorial index of every section in
 * large type, each with its item count and a one-line summary. Tapping a row
 * opens the same full-screen window the dock does on desktop.
 */
export default function MobileNav({ onSelect }: Props) {
  return (
    <nav className="mobile-sections" aria-label="Sections">
      <div className="mobile-section-heading">Explore</div>
      <ul className="mobile-index">
        {mobileOrder.map((key) => {
          const count = counts[key];
          return (
            <li key={key}>
              <button type="button" className="mobile-index-row" onClick={() => onSelect(key)}>
                <span className="mobile-index-ico" aria-hidden="true">
                  <svg viewBox="0 0 24 24">{icons[key]}</svg>
                </span>
                <span className="mobile-index-text">
                  <span className="mobile-index-name">
                    <span>{viewTitles[key]}</span>
                    {count !== undefined && (
                      <span className="mobile-index-count">
                        {String(count).padStart(2, "0")}
                      </span>
                    )}
                  </span>
                  <span className="mobile-index-desc">{blurbs[key]}</span>
                </span>
                <svg
                  className="mobile-index-arrow"
                  viewBox="0 0 24 24"
                  width="18"
                  height="18"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  aria-hidden="true"
                >
                  <path d="M5 12h14M13 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
