"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ResumeViewer from "@/components/ResumeViewer";
import StackPhysics from "@/components/StackPhysics";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { research } from "@/content/research";
import { experience, certifications } from "@/content/experience";
import { commands } from "@/content/commands";
import type { RepoStats, ViewKey } from "@/lib/types";

/* ═══════════ shared bits ═══════════ */

function ViewHeader({
  title,
  count,
  subtitle,
}: {
  title: string;
  count?: string;
  subtitle?: string;
}) {
  return (
    <header className="view-head">
      <div className="view-head-row">
        <h2>{title}</h2>
        {count && <span className="view-count">{count}</span>}
      </div>
      {subtitle && <p className="view-sub">{subtitle}</p>}
    </header>
  );
}

function Tags({ items }: { items: string[] }) {
  return (
    <div className="tags">
      {items.map((t) => (
        <span className="tag" key={t}>
          {t}
        </span>
      ))}
    </div>
  );
}

function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="bullets">
      {items.map((b) => (
        <li key={b}>{b}</li>
      ))}
    </ul>
  );
}

function ArrowUpRight() {
  return (
    <svg
      viewBox="0 0 24 24"
      width="13"
      height="13"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M7 17L17 7M9 7h8v8" />
    </svg>
  );
}

/** Renders the screenshot, or a labelled well naming the file it expects.
    Click opens it full-size in a viewport-covering lightbox. */
function Shot({
  src,
  alt,
  slug,
  badges,
}: {
  src: string | null;
  alt: string;
  slug: string;
  badges?: string[];
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOpen(false);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [open]);

  if (!src) {
    return <div className="shot placeholder">drop /public/images/projects/{slug}.png</div>;
  }

  return (
    <>
      <button
        type="button"
        className="shot shot-zoomable"
        onClick={() => setOpen(true)}
        aria-label={`View larger: ${alt}`}
      >
        <Image src={src} alt={alt} fill sizes="(max-width: 860px) 100vw, 680px" />
        {badges && badges.length > 0 && (
          <span className="shot-badges" aria-hidden="true">
            {badges.map((b) => (
              <span key={b} className="shot-badge">
                {b}
              </span>
            ))}
          </span>
        )}
        <span className="shot-zoom-hint" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none">
            <circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="1.6" />
            <path
              d="M15.5 15.5 21 21"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M10.5 8v5M8 10.5h5"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
        </span>
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="shot-lightbox" onClick={() => setOpen(false)}>
            <button
              type="button"
              className="shot-lightbox-close"
              aria-label="Close"
              onClick={() => setOpen(false)}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none">
                <path
                  d="M6 6l12 12M18 6 6 18"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </button>
            {/* eslint-disable-next-line @next/next/no-img-element -- full-res
                original, deliberately bypassing the optimizer's crop/scale */}
            <img
              src={src}
              alt={alt}
              className="shot-lightbox-img"
              onClick={(e) => e.stopPropagation()}
            />
          </div>,
          document.body,
        )}
    </>
  );
}

/* ═══════════ About ═══════════ */

function About() {
  const facts = [profile.location, "BINUS University"];

  return (
    <div className="view-stack">
      <header className="about-hero">
        <h2>{profile.name}</h2>
        <p className="view-sub">Computer Science | Intelligent Systems</p>
        <div className="fact-pills">
          {facts.map((fact) => (
            <span className="fact-pill" key={fact}>
              {fact}
            </span>
          ))}
        </div>
      </header>

      <div className="about-split">
        <div className="about-bio">
          {profile.bio.map((p, i) => (
            <p key={p.slice(0, 24)} className={i === 0 ? "bio-lead" : undefined}>
              {p}
            </p>
          ))}
        </div>

        <aside className="about-aside">
          <div className="section-heading">Education</div>
          <div className="edu-list">
            {profile.education.map((e) => (
              <div className="edu-card" key={e.school}>
                <div className="edu-top">
                  <div className="edu-school">{e.school}</div>
                  <span className="meta-pill">{e.period}</span>
                </div>
                <div className="edu-cred">{e.credential}</div>
                <div className="edu-foot">
                  <span>{e.location}</span>
                  {e.detail && <span className="edu-gpa">{e.detail}</span>}
                </div>
              </div>
            ))}
          </div>
        </aside>
      </div>
    </div>
  );
}

/* ═══════════ Projects ═══════════ */

function Projects({ repoStats }: { repoStats: RepoStats }) {
  return (
    <div className="view-stack">
      <ViewHeader
        title="Things I built"
        count={`${projects.length} projects`}
        subtitle="Each started as a real-world problem worth solving."
      />

      <div className="card-list">
        {projects.map((p) => {
          const gh = p.githubRepo ? repoStats[p.githubRepo] : undefined;

          return (
            <article className="glass-card proj-card" key={p.slug}>
              <Shot
                src={p.image}
                alt={p.imageAlt}
                slug={p.slug}
                badges={[p.period, p.team]}
              />

              <div className="proj-body">
                <div className="proj-head">
                  <div>
                    <h3>{p.title}</h3>
                    <div className="proj-role">{p.role}</div>
                  </div>
                  {p.links.length > 0 && (
                    <div className="card-actions">
                      {p.links.map((l) => (
                        <a
                          key={l.href}
                          className="pill-link"
                          href={l.href}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {l.label}
                          <ArrowUpRight />
                        </a>
                      ))}
                    </div>
                  )}
                </div>

                <p className="card-copy">{p.body}</p>

                {p.metrics && p.metrics.length > 0 && (
                  <div className="proj-metrics">
                    {p.metrics.map((m) => (
                      <div className="metric-box" key={m.value}>
                        <div className="metric-val">{m.value}</div>
                        <div className="metric-lbl">{m.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                <Bullets items={p.highlights} />

                <div className="card-foot">
                  <Tags items={p.stack} />
                  {gh && (gh.language || gh.stars > 0) && (
                    <div className="gh-badges">
                      {gh.language && <span className="gh-badge">{gh.language}</span>}
                      {gh.stars > 0 && <span className="gh-badge">★ {gh.stars}</span>}
                    </div>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════ Research ═══════════ */

function Research() {
  return (
    <div className="view-stack">
      <ViewHeader
        title="Publications"
        count={`${research.length} accepted`}
        subtitle="Starting from curiosity and pushing through controlled empirical experiments."
      />

      <div className="card-list">
        {research.map((r) => (
          <article className="glass-card paper-card" key={r.slug}>
            <div className="paper-badges">
              <span className="status-pill">{r.statusLabel}</span>
              <span className="meta-pill strong">{r.venue}</span>
              <span className="meta-pill">{r.authorship}</span>
              <span className="meta-pill">{r.team}</span>
            </div>

            <h3 className="paper-title">{r.title}</h3>
            <p className="card-copy">{r.body}</p>

            <div className="findings-box">
              <div className="findings-label">Key findings</div>
              <Bullets items={r.highlights} />
            </div>

            {r.links.length > 0 && (
              <div className="card-foot right">
                {r.links.map((l) => (
                  <a
                    key={l.href}
                    className="pill-link"
                    href={l.href}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {l.label}
                    <ArrowUpRight />
                  </a>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
}

/* ═══════════ Experience ═══════════ */

function Experience() {
  return (
    <div className="view-stack">
      <ViewHeader
        title="Where I've been"
        count={`${experience.length} roles`}
        subtitle="Leadership and community roles across HIMTI and Bina Nusantara University."
      />

      <div className="timeline">
        {experience.map((e) => {
          const isCurrent = e.period.toLowerCase().includes("present");
          return (
            <div className={`tl-item${isCurrent ? " is-current" : ""}`} key={e.id}>
              <div className="tl-track" aria-hidden="true" />
              <div className="glass-card tl-card">
                <div className="tl-head">
                  <h3>{e.role}</h3>
                  <span className="meta-pill">{e.period}</span>
                </div>
                <div className="tl-org">{e.org}</div>
                {e.notes.map((n) => (
                  <p className="tl-note" key={n.slice(0, 24)}>
                    {n}
                  </p>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      <section className="subsection">
        <div className="section-heading">Certifications &amp; community</div>
        <div className="cert-grid">
          {certifications.map((c) => (
            <div className="glass-card cert-card" key={c.title}>
              <div className="cert-top">
                <div className="cert-title">{c.title}</div>
                <span className="meta-pill">{c.date}</span>
              </div>
              <div className="cert-issuer">{c.issuer}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ═══════════ Stack ═══════════ */

function Stack() {
  return <StackPhysics />;
}

/* ═══════════ Contact ═══════════ */

function ContactIcon({ label }: { label: string }) {
  if (label === "GitHub") {
    // Small static SVG brand mark matching MobileHero.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="contact-logo" src="/icons/github.svg" alt="" />;
  }
  if (label === "LinkedIn") {
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="contact-logo" src="/icons/linkedin.png" alt="" />;
  }
  return (
    <svg
      viewBox="0 0 24 24"
      width="18"
      height="18"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3.5 7l8.5 6 8.5-6" />
    </svg>
  );
}

function Contact() {
  const [copied, setCopied] = useState(false);

  const copyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      /* Clipboard blocked — user can still click the direct mailto link. */
    }
  };

  return (
    <div className="view-stack">
      <ViewHeader
        title="Get in touch"
        subtitle="Reach out directly or find my work online."
      />

      <div className="contact-list">
        {profile.links.map((l) => {
          const isEmail = !l.external && l.href.startsWith("mailto:");
          return (
            <div className="glass-card contact-card" key={l.href}>
              <a
                className="contact-main"
                href={l.href}
                {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
              >
                <span className="contact-ico" aria-hidden="true">
                  <ContactIcon label={l.label} />
                </span>
                <span className="contact-info">
                  <span className="contact-label">{l.label}</span>
                  <span className="contact-val">{l.value}</span>
                </span>
              </a>

              <div className="contact-actions">
                {isEmail && (
                  <button
                    type="button"
                    className={`copy-btn${copied ? " is-copied" : ""}`}
                    onClick={() => void copyEmail(l.value)}
                  >
                    {copied ? "Copied ✓" : "Copy"}
                  </button>
                )}
                <a
                  className="contact-go"
                  href={l.href}
                  aria-label={`Open ${l.label}`}
                  {...(l.external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                >
                  <ArrowUpRight />
                </a>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ═══════════ Resume ═══════════ */

function Resume() {
  return (
    <div className="view-stack">
      <div className="resume-bar">
        <div className="resume-bar-actions">
          <a
            className="btn"
            href="/resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
          >
            Open
            <ArrowUpRight />
          </a>
          <a className="btn primary" href="/resume.pdf" download>
            <svg
              viewBox="0 0 24 24"
              width="13"
              height="13"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M12 3v12" />
              <path d="m7 10 5 5 5-5" />
              <path d="M5 20h14" />
            </svg>
            Download PDF
          </a>
        </div>
      </div>

      <div className="resume-tray">
        <ResumeViewer src="/resume.pdf" />
      </div>
    </div>
  );
}

/* ═══════════ Help ═══════════ */

const GESTURES = [
  { keys: ["⌘K", "/"], label: "Focus search bar" },
  { keys: ["↑", "↓"], label: "Navigate results" },
  { keys: ["Esc"], label: "Close window or search" },
  { keys: ["Drag"], label: "Rearrange or swap widgets" },
];

function Help() {
  return (
    <div className="view-stack">
      <ViewHeader
        title="Shortcuts & search"
        subtitle="Search for any project, paper, skill, or shortcut in the center bar—or click an icon in the dock."
      />

      <div className="glass-card kbd-strip">
        {GESTURES.map((g) => (
          <div className="kbd-item" key={g.label}>
            <span className="kbd-keys">
              {g.keys.map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </span>
            <span className="kbd-label">{g.label}</span>
          </div>
        ))}
      </div>

      <section className="subsection">
        <div className="section-heading">Available shortcuts</div>
        <div className="cmd-grid">
          {commands.map((c) => (
            <div className="glass-card cmd-card" key={c.name}>
              <div className="cmd-card-top">
                <code className="cmd-name">{c.name}</code>
                {c.aliases.length > 0 && (
                  <span className="cmd-aliases">{c.aliases.join(", ")}</span>
                )}
              </div>
              <div className="cmd-desc">{c.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

/* ═══════════ dispatch ═══════════ */

export function View({ view, repoStats }: { view: ViewKey; repoStats: RepoStats }) {
  switch (view) {
    case "about":
      return <About />;
    case "projects":
      return <Projects repoStats={repoStats} />;
    case "research":
      return <Research />;
    case "experience":
      return <Experience />;
    case "stack":
      return <Stack />;
    case "contact":
      return <Contact />;
    case "resume":
      return <Resume />;
    case "help":
      return <Help />;
  }
}
