"use client";

import { useEffect } from "react";
import { useTheme } from "@/components/ThemeProvider";
import type { Theme } from "@/lib/constants";

/**
 * Applies the theme saved on the account when it differs from this browser's
 * cookie, e.g. the first visit from a new device.
 */
export default function ThemeSync({ savedTheme }: { savedTheme?: Theme }) {
  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (savedTheme && savedTheme !== theme) setTheme(savedTheme);
    // Only on first load: later changes come from the switcher itself.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}
