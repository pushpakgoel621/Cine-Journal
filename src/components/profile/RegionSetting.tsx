"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/Toast";
import { REGIONS } from "@/lib/constants";

/** Region for release dates and where-to-watch. Empty means "detect from my browser". */
export default function RegionSetting({ saved, detected }: { saved: string | null; detected: string }) {
  const router = useRouter();
  const { addToast } = useToast();
  const [value, setValue] = useState(saved ?? "");
  const [busy, setBusy] = useState(false);
  const detectedName = REGIONS.find((r) => r.code === detected)?.name ?? detected;

  const save = async (next: string) => {
    setValue(next);
    setBusy(true);
    try {
      const res = await fetch("/api/user/preferences", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region: next || null }),
      });
      if (!res.ok) throw new Error();
      addToast("Region saved", "success");
      router.refresh();
    } catch {
      addToast("Couldn't save your region", "error");
      setValue(saved ?? "");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="form-field">
      <label htmlFor="region" className="form-label">
        Region
      </label>
      <select id="region" className="form-select" value={value} onChange={(e) => save(e.target.value)} disabled={busy}>
        <option value="">Automatic ({detectedName})</option>
        {REGIONS.map((r) => (
          <option key={r.code} value={r.code}>
            {r.name}
          </option>
        ))}
      </select>
      <p className="form-hint">Used for streaming services, cinema listings and release dates.</p>
    </div>
  );
}
