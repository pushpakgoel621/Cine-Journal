/**
 * Ready-made profile banners. A user's `coverImage` is either an https image URL
 * (their own upload) or "preset:<id>" for one of these, so no upload is needed.
 */
export type BannerPreset = { id: string; name: string; background: string };

const NOISE = "repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0 2px, transparent 2px 6px)";

export const BANNER_PRESETS: BannerPreset[] = [
  {
    id: "premiere",
    name: "Premiere night",
    background:
      "radial-gradient(600px 260px at 12% 0%, rgba(216,27,86,.75), transparent 70%), radial-gradient(600px 260px at 92% 100%, rgba(123,60,255,.7), transparent 70%), #0b0a17",
  },
  {
    id: "neon-noir",
    name: "Neon noir",
    background:
      "linear-gradient(115deg, #0b0a17 0%, #1a1038 45%, #3a0d4d 75%, #d81b56 140%), " + NOISE,
  },
  {
    id: "golden-hour",
    name: "Golden hour",
    background: "linear-gradient(120deg, #2a0f3d 0%, #b8325a 45%, #ff8a4c 80%, #ffc23d 110%)",
  },
  {
    id: "midnight-cyan",
    name: "Midnight screen",
    background:
      "radial-gradient(700px 300px at 80% 10%, rgba(61,220,255,.55), transparent 70%), linear-gradient(160deg, #07122b, #0b0a17)",
  },
  {
    id: "cinema-red",
    name: "Red curtain",
    background:
      "repeating-linear-gradient(90deg, #7d0f2f 0 36px, #a3153d 36px 72px, #7d0f2f 72px 108px), linear-gradient(#000, #000)",
  },
  {
    id: "film-strip",
    name: "Film strip",
    background:
      "repeating-linear-gradient(90deg, transparent 0 18px, rgba(255,255,255,.85) 18px 34px, transparent 34px 52px) 0 10px / 100% 14px no-repeat, repeating-linear-gradient(90deg, transparent 0 18px, rgba(255,255,255,.85) 18px 34px, transparent 34px 52px) 0 calc(100% - 10px) / 100% 14px no-repeat, linear-gradient(135deg, #14122a, #2a1250)",
  },
  {
    id: "aurora",
    name: "Aurora",
    background:
      "radial-gradient(520px 220px at 20% 30%, rgba(61,220,255,.55), transparent 70%), radial-gradient(520px 240px at 70% 70%, rgba(169,139,255,.6), transparent 70%), radial-gradient(400px 200px at 95% 20%, rgba(255,107,139,.5), transparent 70%), #0b0a17",
  },
  {
    id: "sunset-drive",
    name: "Sunset drive",
    background:
      "linear-gradient(180deg, #1b0b3a 0%, #7b2a8f 40%, #ff6b8b 72%, #ffc23d 100%)",
  },
  {
    id: "grindhouse",
    name: "Grindhouse",
    background:
      "radial-gradient(circle at 50% 120%, rgba(255,194,61,.5), transparent 60%), repeating-linear-gradient(45deg, #1a1325 0 14px, #150f20 14px 28px)",
  },
  {
    id: "spotlight",
    name: "Spotlight",
    background:
      "conic-gradient(from 200deg at 50% -20%, transparent 0 20%, rgba(255,255,255,.22) 28%, transparent 36%), linear-gradient(#0b0a17, #1c1536)",
  },
  {
    id: "mint-matinee",
    name: "Matinee",
    background: "linear-gradient(120deg, #0d2b3a 0%, #137a7f 55%, #7be0c3 110%)",
  },
  {
    id: "violet-haze",
    name: "Violet haze",
    background: "linear-gradient(135deg, #7b3cff 0%, #d81b56 100%)",
  },
];

const PRESET_PREFIX = "preset:";

export function presetValue(id: string): string {
  return PRESET_PREFIX + id;
}

export function findPreset(value: string | null | undefined): BannerPreset | null {
  if (!value || !value.startsWith(PRESET_PREFIX)) return null;
  return BANNER_PRESETS.find((p) => p.id === value.slice(PRESET_PREFIX.length)) ?? null;
}

/** True for a preset we know about, or an https URL. */
export function isValidBanner(value: string): boolean {
  if (value.startsWith(PRESET_PREFIX)) return findPreset(value) !== null;
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
}
