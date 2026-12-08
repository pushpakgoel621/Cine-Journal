"use client";

import { useState } from "react";
import Icon from "@/components/Icon";
import { DEFAULT_EMOTIONS } from "@/lib/constants";

interface FeelingsPanelProps {
  selected: string[];
  onChange: (emotions: string[]) => void;
  /** The user's own saved feelings, shown after the defaults. */
  customTags?: string[];
  /** Called with a newly created feeling so it can be saved to the profile. */
  onCreateTag?: (tag: string) => void;
}

export default function FeelingsPanel({
  selected,
  onChange,
  customTags = [],
  onCreateTag,
}: FeelingsPanelProps) {
  const [newTag, setNewTag] = useState("");

  const known = new Set<string>([...DEFAULT_EMOTIONS, ...customTags]);
  // Feelings already on the entry stay visible even if they aren't saved tags.
  const allTags = [...known, ...selected.filter((t) => !known.has(t))];

  const toggleTag = (tag: string) => {
    onChange(selected.includes(tag) ? selected.filter((t) => t !== tag) : [...selected, tag]);
  };

  const addCustomTag = () => {
    const trimmed = newTag.trim().replace(/\s+/g, " ");
    if (!trimmed) return;
    const existing = allTags.find((t) => t.toLowerCase() === trimmed.toLowerCase());
    if (existing) {
      if (!selected.includes(existing)) onChange([...selected, existing]);
    } else {
      onChange([...selected, trimmed]);
      onCreateTag?.(trimmed);
    }
    setNewTag("");
  };

  return (
    <fieldset className="feelings-panel">
      <legend className="form-label">How did it make you feel?</legend>
      <div className="tag-list">
        {allTags.map((tag) => (
          <button
            key={tag}
            type="button"
            className={`tag ${selected.includes(tag) ? "is-active" : ""}`}
            aria-pressed={selected.includes(tag)}
            onClick={() => toggleTag(tag)}
          >
            {tag}
          </button>
        ))}
      </div>
      <div className="feelings-custom">
        <label htmlFor="custom-feeling" className="visually-hidden">
          Add your own feeling
        </label>
        <input
          id="custom-feeling"
          type="text"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addCustomTag();
            }
          }}
          placeholder="Add your own feeling…"
          className="form-input"
          maxLength={30}
        />
        <button
          type="button"
          className="btn btn-secondary"
          onClick={addCustomTag}
          disabled={!newTag.trim()}
        >
          <Icon name="plus" size={18} />
          Add
        </button>
      </div>
    </fieldset>
  );
}
