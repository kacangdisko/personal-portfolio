import { commands, viewTitles } from "@/content/commands";
import { certifications, experience, stack } from "@/content/experience";
import { profile } from "@/content/profile";
import { projects } from "@/content/projects";
import { research } from "@/content/research";
import { levenshtein } from "./fuzzy";
import type { ViewKey } from "./types";

export type SpotlightGroup = "Sections" | "Papers & Projects" | "Experience & Links";

export type SpotlightAction =
  | { kind: "view"; view: ViewKey }
  | { kind: "url"; href: string; external: boolean }
  | { kind: "spotify" };

export interface SpotlightItem {
  id: string;
  group: SpotlightGroup;
  icon: ViewKey | "paper" | "project" | "link" | "music";
  title: string;
  subtitle?: string;
  badges?: string[];
  keywords: string[];
  action: SpotlightAction;
}

const SECTION_ITEMS: SpotlightItem[] = commands
  .filter((c): c is typeof c & { view: ViewKey } => c.view !== null)
  .map((c) => ({
    id: `section-${c.view}`,
    group: "Sections",
    icon: c.view,
    title: viewTitles[c.view],
    subtitle: c.desc,
    keywords: [
      c.name,
      viewTitles[c.view],
      c.desc,
      ...c.aliases,
      ...(c.view === "stack"
        ? [
            ...stack.flatMap((g) => g.items),
            ...certifications.flatMap((cert) => [cert.title, cert.issuer]),
          ]
        : []),
    ],
    action: { kind: "view", view: c.view },
  }));

const RESEARCH_ITEMS: SpotlightItem[] = research.map((r) => ({
  id: `paper-${r.slug}`,
  group: "Papers & Projects",
  icon: "paper",
  title: r.title,
  badges: [r.venue],
  keywords: [r.title, r.venue, r.slug, r.body, "paper", "research", "publication", "ml", "ai"],
  action: { kind: "view", view: "research" },
}));

const PROJECT_ITEMS: SpotlightItem[] = projects.map((p) => ({
  id: `project-${p.slug}`,
  group: "Papers & Projects",
  icon: "project",
  title: p.title,
  badges: p.stack.slice(0, 2),
  keywords: [p.title, p.tagline, p.slug, ...p.stack, "project", "build"],
  action: { kind: "view", view: "projects" },
}));

const EXPERIENCE_ITEMS: SpotlightItem[] = experience.map((e) => ({
  id: `exp-${e.id}`,
  group: "Experience & Links",
  icon: "experience",
  title: e.role,
  subtitle: e.org,
  badges: e.period.split("—")[0]?.trim() ? [e.period.split("—")[0].trim()] : undefined,
  keywords: [e.role, e.org, e.period, "experience", "leadership", "org"],
  action: { kind: "view", view: "experience" },
}));

const LINK_ITEMS: SpotlightItem[] = [
  ...profile.links.map((l) => ({
    id: `link-${l.label.toLowerCase()}`,
    group: "Experience & Links" as const,
    icon: "link" as const,
    title: l.label,
    subtitle: l.value,
    badges: l.external ? ["↗"] : undefined,
    keywords: [l.label, l.value, "contact", "social", "hire"],
    action: { kind: "url" as const, href: l.href, external: l.external },
  })),
  {
    id: "action-spotify",
    group: "Experience & Links",
    icon: "music",
    title: "Currently listening",
    subtitle: "Expand Spotify widget",
    badges: ["Spotify"],
    keywords: ["music", "spotify", "song", "nowplaying", "np", "listening", "playlist"],
    action: { kind: "spotify" },
  },
];

const ALL_ITEMS: SpotlightItem[] = [
  ...SECTION_ITEMS,
  ...RESEARCH_ITEMS,
  ...PROJECT_ITEMS,
  ...EXPERIENCE_ITEMS,
  ...LINK_ITEMS,
];

function scoreItem(item: SpotlightItem, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  const title = item.title.toLowerCase();
  if (title === q) return 120;
  if (title.startsWith(q)) return 100;

  let best = 0;

  // Word-boundary prefix in title (e.g. "med" matches "MedMNIST", "ban" matches "BanSos")
  const titleWords = title.split(/[\s\-:./]+/);
  if (titleWords.some((w) => w.startsWith(q))) best = Math.max(best, 88);
  else if (title.includes(q)) best = Math.max(best, 72);

  for (const rawKw of item.keywords) {
    const kw = rawKw.toLowerCase();
    if (kw === q) best = Math.max(best, 96);
    else if (kw.startsWith(q)) best = Math.max(best, 82);
    else if (kw.includes(q)) best = Math.max(best, 58);
  }

  // Fuzzy tolerance for short single-word typos (e.g. "projcts", "reserch")
  if (best === 0 && q.length >= 3 && !q.includes(" ")) {
    for (const rawKw of [item.title, ...item.keywords]) {
      const words = rawKw.toLowerCase().split(/[\s\-:./]+/);
      for (const w of words) {
        if (Math.abs(w.length - q.length) > 2) continue;
        const d = levenshtein(q, w);
        if (d <= (q.length >= 5 ? 2 : 1)) {
          best = Math.max(best, 44 - d * 8);
        }
      }
    }
  }

  // Gentle priority for Sections when tied with deeper items
  if (best > 0 && item.group === "Sections") best += 4;
  return best;
}

const GROUP_ORDER: SpotlightGroup[] = [
  "Sections",
  "Papers & Projects",
  "Experience & Links",
];

export interface SpotlightSearchResult {
  flat: SpotlightItem[];
  groups: { group: SpotlightGroup; items: SpotlightItem[] }[];
}

export function searchPortfolio(query: string, limit = 6): SpotlightSearchResult {
  const q = query.trim();
  if (!q) return { flat: [], groups: [] };

  const scored = ALL_ITEMS.map((item) => ({ item, score: scoreItem(item, q) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  const grouped = new Map<SpotlightGroup, SpotlightItem[]>();
  for (const { item } of scored) {
    const list = grouped.get(item.group) ?? [];
    list.push(item);
    grouped.set(item.group, list);
  }

  const groups: { group: SpotlightGroup; items: SpotlightItem[] }[] = [];
  const flat: SpotlightItem[] = [];
  for (const group of GROUP_ORDER) {
    const items = grouped.get(group);
    if (items && items.length > 0) {
      groups.push({ group, items });
      flat.push(...items);
    }
  }

  return { flat, groups };
}
