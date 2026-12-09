"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { eggs } from "@/content/commands";
import { profile } from "@/content/profile";
import { searchPortfolio, type SpotlightItem } from "@/lib/spotlightSearch";
import type { SpotifyPayload, ViewKey } from "@/lib/types";
import { icons } from "./Icons";

interface Props {
  hidden: boolean;
  spotify: SpotifyPayload | null;
  onOpenView: (view: ViewKey) => void;
  onExpandSpotify: () => void;
}

function ItemGlyph({ icon }: { icon: SpotlightItem["icon"] }) {
  if (icon === "paper") {
    return (
      <>
        <path d="M14 3H7a2 2 0 00-2 2v14a2 2 0 002 2h10a2 2 0 002-2V8l-5-5z" />
        <path d="M14 3v5h5" />
        <path d="M9 13h6M9 17h4" />
      </>
    );
  }
  if (icon === "project") {
    return (
      <>
        <path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2V7z" />
      </>
    );
  }
  if (icon === "link") {
    return (
      <>
        <path d="M7 17L17 7M9 7h8v8" />
      </>
    );
  }
  if (icon === "music") {
    return (
      <>
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
      </>
    );
  }
  return icons[icon];
}

export default function SpotlightStage({
  hidden,
  spotify,
  onOpenView,
  onExpandSpotify,
}: Props) {
  const [value, setValue] = useState("");
  const [focused, setFocused] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [eggLines, setEggLines] = useState<string[] | null>(null);

  const rootRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const trimmed = value.trim();
  const searchResult = useMemo(() => searchPortfolio(trimmed, 6), [trimmed]);
  const flatItems = searchResult.flat;
  const exactEgg = eggs[trimmed.toLowerCase()] ?? null;

  const showDropdown =
    !hidden && focused && trimmed.length > 0 && (flatItems.length > 0 || Boolean(eggLines));

  /* Keep active selection valid whenever query results change. */
  useEffect(() => {
    setActiveIndex(0);
    setEggLines(null);
  }, [trimmed]);

  /* Global Cmd+K / Ctrl+K or `/` focuses search quietly. */
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!hidden) {
          setFocused(true);
          inputRef.current?.focus();
        }
        return;
      }
      if (
        e.key === "/" &&
        !hidden &&
        !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)
      ) {
        e.preventDefault();
        setFocused(true);
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [hidden]);

  /* Close dropdown when clicking outside the Spotlight stage. */
  useEffect(() => {
    if (!focused) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current?.contains(e.target as Node)) return;
      setFocused(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [focused]);

  const runAction = useCallback(
    (item: SpotlightItem) => {
      setValue("");
      setFocused(false);
      setEggLines(null);
      inputRef.current?.blur();

      if (item.action.kind === "view") {
        onOpenView(item.action.view);
      } else if (item.action.kind === "spotify") {
        if (spotify?.configured && spotify.track) {
          onExpandSpotify();
        }
      } else if (item.action.kind === "url") {
        if (item.action.external) {
          window.open(item.action.href, "_blank", "noopener,noreferrer");
        } else {
          window.location.href = item.action.href;
        }
      }
    },
    [onExpandSpotify, onOpenView, spotify],
  );

  const onKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((i) => (i + 1) % flatItems.length);
    } else if (e.key === "ArrowUp") {
      if (flatItems.length === 0) return;
      e.preventDefault();
      setActiveIndex((i) => (i - 1 + flatItems.length) % flatItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (exactEgg) {
        setEggLines(exactEgg);
        return;
      }
      const chosen = flatItems[activeIndex];
      if (chosen) {
        runAction(chosen);
      }
    } else if (e.key === "Escape") {
      e.preventDefault();
      setValue("");
      setEggLines(null);
      setFocused(false);
      inputRef.current?.blur();
    }
  };

  let runningIndex = 0;

  return (
    <section
      ref={rootRef}
      className={`spotlight-stage${hidden ? " is-receded" : ""}${
        showDropdown ? " has-results" : ""
      }`}
      aria-label="Search portfolio"
      aria-hidden={hidden}
    >
      <div className="spotlight-hero">
        <h1 className="spotlight-name">{profile.name}</h1>
        <p className="spotlight-tag">Computer Science | Intelligent Systems</p>
      </div>

      <div className="spotlight-search-wrap">
        <div
          className="spotlight-bar"
          onClick={() => {
            setFocused(true);
            inputRef.current?.focus();
          }}
        >
          <svg
            className="spotlight-lens"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.5 4.5" strokeLinecap="round" />
          </svg>
          <input
            ref={inputRef}
            id="spotlight-input"
            value={value}
            onFocus={() => setFocused(true)}
            onChange={(e) => {
              setValue(e.target.value);
              setFocused(true);
            }}
            onKeyDown={onKeyDown}
            autoComplete="off"
            autoCapitalize="off"
            spellCheck={false}
            tabIndex={hidden ? -1 : 0}
            role="combobox"
            aria-expanded={showDropdown}
            aria-controls="spotlight-results"
            aria-autocomplete="list"
            aria-label="Search projects, papers, or sections"
            placeholder="Search projects, papers, or sections..."
          />
          {value && (
            <button
              type="button"
              className="spotlight-clear"
              aria-label="Clear search"
              onClick={(e) => {
                e.stopPropagation();
                setValue("");
                setEggLines(null);
                inputRef.current?.focus();
              }}
            >
              ×
            </button>
          )}
        </div>

        {showDropdown && (
          <div id="spotlight-results" className="spotlight-panel" role="listbox">
            {eggLines ? (
              <div className="spotlight-egg">
                <div className="spotlight-egg-cmd">~ % {trimmed.toLowerCase()}</div>
                {eggLines.map((line) => (
                  <div key={line} className="spotlight-egg-out">
                    {line}
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div className="spotlight-groups">
                  {searchResult.groups.map((grp) => (
                    <div key={grp.group} className="spotlight-group">
                      <div className="spotlight-group-label">{grp.group}</div>
                      {grp.items.map((item) => {
                        const idx = runningIndex++;
                        const isSelected = idx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            role="option"
                            aria-selected={isSelected}
                            className={`spotlight-item${isSelected ? " is-selected" : ""}`}
                            onMouseEnter={() => setActiveIndex(idx)}
                            onClick={() => runAction(item)}
                          >
                            <span className="spotlight-item-ico" aria-hidden="true">
                              <svg viewBox="0 0 24 24">
                                <ItemGlyph icon={item.icon} />
                              </svg>
                            </span>
                            <span className="spotlight-item-text">
                              <span className="spotlight-item-title">{item.title}</span>
                              {item.subtitle && (
                                <span className="spotlight-item-sub">{item.subtitle}</span>
                              )}
                            </span>
                            {item.badges && item.badges.length > 0 && (
                              <span className="spotlight-item-badges">
                                {item.badges.map((tag) => (
                                  <span key={tag} className="spotlight-item-badge">
                                    {tag}
                                  </span>
                                ))}
                              </span>
                            )}
                            {isSelected && (
                              <span className="spotlight-enter" aria-hidden="true">
                                ↵
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>

                <div className="spotlight-panel-foot" aria-hidden="true">
                  <span>↑↓ navigate</span>
                  <span>↵ open</span>
                  <span>esc close</span>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
