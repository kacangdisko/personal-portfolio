"use client";

import type { JSX } from "react";
import { profile } from "@/content/profile";
import type { ViewKey } from "@/lib/types";
import { icons } from "./Icons";

interface Props {
  onOpen: (view: ViewKey) => void;
}

/** Duotone frosted-glass glyphs matching desktop's Icons.tsx, for links without
    a brand mark (see brandLogos below). */
const socialIcons: Record<string, JSX.Element> = {
  Email: icons.contact,
};

/** Official brand marks (white versions, in /public/icons) for the services
    that have one. Mobile only — the desktop Contact window keeps its own
    look. Anything not listed here falls back to a line glyph above. */
const brandLogos: Record<string, string> = {
  GitHub: "/icons/github.svg",
  LinkedIn: "/icons/linkedin.png",
};

/**
 * Mobile's landing content: name and tagline (unchanged), plus the two most
 * likely next actions (the buttons) and a way to reach out without opening
 * the Contact section first (the row of links below, pulled straight from
 * profile.links).
 */
const [firstName, ...others] = profile.name.split(" ");
const restOfName = others.join(" ");

export default function MobileHero({ onOpen }: Props) {
  return (
    <div className="mobile-hero">
      {/* First name on its own line, the rest below in a softer tone. A
          light sweeps across both every few seconds (see .name-shine). */}
      <h1 className="mobile-hero-name">
        <span className="name-shine name-first">{firstName}</span>
        {restOfName && <span className="name-shine name-rest">{restOfName}</span>}
      </h1>
      <div className="mobile-hero-tagline">Computer Science | Intelligent Systems</div>

      <div className="mobile-hero-actions">
        <button
          type="button"
          className="mobile-action-btn mobile-action-primary"
          aria-label="View Projects"
          onClick={() => onOpen("projects")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {icons.projects}
          </svg>
          <span>View projects</span>
        </button>
        <button
          type="button"
          className="mobile-action-btn"
          aria-label="View Resume"
          onClick={() => onOpen("resume")}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {icons.resume}
          </svg>
          <span>View resume</span>
        </button>
      </div>

      <div className="mobile-hero-social">
        {profile.links.map((l) => (
          <a
            key={l.href}
            className="mobile-social-btn"
            href={l.href}
            aria-label={l.label}
            {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          >
            {brandLogos[l.label] ? (
              // A tiny static icon; next/image's optimizer adds nothing here.
              // eslint-disable-next-line @next/next/no-img-element
              <img className="mobile-social-logo" src={brandLogos[l.label]} alt="" />
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {socialIcons[l.label] ?? <circle cx="12" cy="12" r="8" />}
              </svg>
            )}
          </a>
        ))}
      </div>
    </div>
  );
}
