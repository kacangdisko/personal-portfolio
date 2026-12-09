import type { ViewKey } from "@/lib/types";
import type { JSX } from "react";

/** Duotone frosted-glass glyphs — subtle interior fill paired with crisp stroke. */
export const icons: Record<ViewKey, JSX.Element> = {
  about: (
    <>
      <circle cx="12" cy="8" r="3.6" fill="currentColor" fillOpacity="0.22" />
      <path
        d="M5 19.5c.8-3.3 3.6-5.2 7-5.2s6.2 1.9 7 5.2"
        fill="currentColor"
        fillOpacity="0.16"
      />
    </>
  ),
  projects: (
    <>
      <rect x="3.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.22" />
      <rect x="13.5" y="3.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.12" />
      <rect x="3.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.12" />
      <rect x="13.5" y="13.5" width="7" height="7" rx="2" fill="currentColor" fillOpacity="0.22" />
    </>
  ),
  research: (
    <>
      <path
        d="M4 5.5A2.5 2.5 0 016.5 3H12v16.5H6.5A2.5 2.5 0 004 21V5.5z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path
        d="M20 5.5A2.5 2.5 0 0017.5 3H12v16.5h5.5A2.5 2.5 0 0120 21V5.5z"
        fill="currentColor"
        fillOpacity="0.1"
      />
    </>
  ),
  experience: (
    <>
      <rect x="3.5" y="7.5" width="17" height="12" rx="2.5" fill="currentColor" fillOpacity="0.18" />
      <path d="M8.5 7.5V5.5A1.5 1.5 0 0110 4h4a1.5 1.5 0 011.5 1.5v2" fill="none" />
      <path d="M3.5 12.5h17" fill="none" />
    </>
  ),
  stack: (
    <>
      <rect x="6.5" y="6.5" width="11" height="11" rx="2.2" fill="currentColor" fillOpacity="0.2" />
      <rect x="10" y="10" width="4" height="4" rx="0.8" fill="currentColor" fillOpacity="0.35" />
      <path
        d="M9.5 3.5v3M14.5 3.5v3M9.5 17.5v3M14.5 17.5v3M3.5 9.5h3M3.5 14.5h3M17.5 9.5h3M17.5 14.5h3"
        fill="none"
      />
    </>
  ),
  contact: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" fill="currentColor" fillOpacity="0.18" />
      <path d="M4.2 7.2l7.8 5.8 7.8-5.8" fill="none" />
    </>
  ),
  resume: (
    <>
      <path
        d="M14 3.5H7.5A2 2 0 005.5 5.5v13a2 2 0 002 2h9a2 2 0 002-2V8l-4.5-4.5z"
        fill="currentColor"
        fillOpacity="0.18"
      />
      <path d="M14 3.5V8h4.5M9 12.5h6M9 16h4" fill="none" />
    </>
  ),
  help: (
    <path
      d="M18 3a3 3 0 00-3 3v12a3 3 0 003 3 3 3 0 003-3 3 3 0 00-3-3H6a3 3 0 00-3 3 3 3 0 003 3 3 3 0 003-3V6a3 3 0 00-3-3 3 3 0 00-3 3 3 3 0 003 3h12a3 3 0 003-3 3 3 0 00-3-3z"
      fill="currentColor"
      fillOpacity="0.14"
    />
  ),
};
