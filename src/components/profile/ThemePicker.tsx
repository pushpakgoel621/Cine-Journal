"use client";

import { useSyncExternalStore } from "react";

const THEMES = [
  { id: "cinema", name: "Cinema", blurb: "Midnight violet and coral", colors: ["#0b0a17", "#d81b56", "#7b3cff"] },
  { id: "noir", name: "Noir", blurb: "Black, white and one red", colors: ["#0a0a0a", "#f2f2f2", "#e50914"] },
  { id: "vhs", name: "Retro VHS", blurb: "Purple haze, teal glow, scan lines", colors: ["#140a28", "#ff4fd8", "#2ef2ff"] },
] as const;

function subscribe(cb: () => void) {
  const obs = new MutationObserver(cb);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => obs.disconnect();
}
const getTheme = () => document.documentElement.getAttribute("data-theme") || "cinema";

/** Theme is stored in this browser only; layout.tsx applies it before first paint. */
export default function ThemePicker() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "cinema");

  const choose = (id: string) => {
    const root = document.documentElement;
    if (id === "cinema") root.removeAttribute("data-theme");
    else root.setAttribute("data-theme", id);
    try {
      if (id === "cinema") localStorage.removeItem("cj-theme");
      else localStorage.setItem("cj-theme", id);
    } catch {
      /* storage blocked: the theme still applies for this visit */
    }
  };

  return (
    <div className="theme-grid" role="radiogroup" aria-label="Theme">
      {THEMES.map((t) => (
        <button
          key={t.id}
          type="button"
          role="radio"
          aria-checked={theme === t.id}
          className={`theme-card ${theme === t.id ? "is-selected" : ""}`}
          onClick={() => choose(t.id)}
        >
          <span className="theme-swatch" aria-hidden="true">
            {t.colors.map((c) => (
              <span key={c} style={{ background: c }} />
            ))}
          </span>
          <strong>{t.name}</strong>
          <small>{t.blurb}</small>
        </button>
      ))}
    </div>
  );
}
