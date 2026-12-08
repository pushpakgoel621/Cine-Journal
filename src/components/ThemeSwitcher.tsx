"use client";

import { useTheme } from "@/components/ThemeProvider";
import type { Theme } from "@/lib/constants";

const OPTIONS: { id: Theme; label: string; description: string }[] = [
  { id: "traditional", label: "Traditional", description: "Paper, ink and old type" },
  { id: "modern", label: "Modern", description: "Dark, clean and minimal" },
];

export default function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="theme-switcher" role="radiogroup" aria-label="Theme">
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          role="radio"
          aria-checked={theme === option.id}
          className={`theme-option ${theme === option.id ? "is-active" : ""}`}
          onClick={() => setTheme(option.id)}
        >
          <span className={`theme-swatch theme-swatch-${option.id}`} aria-hidden="true" />
          <span className="theme-option-text">
            <span className="theme-option-label">{option.label}</span>
            <span className="theme-option-desc">{option.description}</span>
          </span>
        </button>
      ))}
    </div>
  );
}
