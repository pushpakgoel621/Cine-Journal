import { cookies, headers } from "next/headers";
import { isValidTimeZone } from "@/lib/dates";
import { TZ_COOKIE } from "@/lib/constants";

/** The viewer's time zone, from the cookie the browser sets. */
export async function getTimeZone(): Promise<string> {
  const value = (await cookies()).get(TZ_COOKIE)?.value;
  if (isValidTimeZone(value)) return value;
  const fallback = process.env.DEFAULT_TIMEZONE;
  return isValidTimeZone(fallback) ? fallback : "UTC";
}

const REGION_RE = /^[A-Z]{2}$/;

/**
 * Two-letter region for release dates and streaming services: the saved
 * preference, else the browser's language (en-IN → IN), else DEFAULT_REGION.
 */
export async function getRegion(saved?: string | null): Promise<string> {
  if (saved && REGION_RE.test(saved)) return saved;
  const lang = (await headers()).get("accept-language") ?? "";
  const match = lang.match(/^[a-z]{2,3}-([A-Z]{2})\b/i);
  if (match) return match[1].toUpperCase();
  const fallback = process.env.DEFAULT_REGION?.toUpperCase();
  return fallback && REGION_RE.test(fallback) ? fallback : "US";
}
