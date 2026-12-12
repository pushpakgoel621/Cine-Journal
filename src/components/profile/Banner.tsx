import { findPreset } from "@/lib/banners";

/** The banner behind a profile: a preset design, an uploaded image, or the default glow. */
export default function Banner({ value, children }: { value: string | null; children?: React.ReactNode }) {
  const preset = findPreset(value);
  const isImage = !!value && !preset && value.startsWith("https://");
  return (
    <div
      className={`profile-cover ${preset || isImage ? "" : "profile-cover-empty"}`}
      style={preset ? { background: preset.background } : undefined}
    >
      {isImage && (
        // eslint-disable-next-line @next/next/no-img-element -- user-chosen banner, any host
        <img src={value} alt="" className="profile-cover-img" />
      )}
      {children}
    </div>
  );
}
