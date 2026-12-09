import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getRecap } from "@/lib/recap";
import { getTimeZone } from "@/lib/locale";
import { jsonError } from "@/lib/api";

// Bebas Neue as TTF (Google serves TTF to user agents that don't ask for woff2).
async function loadDisplayFont(): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch("https://fonts.googleapis.com/css2?family=Bebas+Neue", {
      headers: { "User-Agent": "Mozilla/5.0 (Windows NT 6.1)" },
      next: { revalidate: 86400 * 30 },
      signal: AbortSignal.timeout(4000),
    }).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\) format\('(?:truetype|opentype)'\)/)?.[1];
    if (!url) return null;
    return await fetch(url, { signal: AbortSignal.timeout(4000) }).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

const BG = "#0b0a17";
const CORAL = "#ff6b8b";
const CYAN = "#3ddcff";
const GOLD = "#ffc23d";
const TEXT = "#f5f3ff";
const MUTED = "#a39dc7";

/** A 1080×1350 share card of the year, for stories and posts. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ year: string }> }) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return jsonError("Unauthorized", 401);

  const raw = (await params).year;
  if (!/^\d{4}$/.test(raw)) return jsonError("Not found", 404);
  const year = Number(raw);

  const timeZone = await getTimeZone();
  const [recap, user, font] = await Promise.all([
    getRecap(userId, year, timeZone),
    prisma.user.findUnique({ where: { id: userId }, select: { displayName: true, username: true } }),
    loadDisplayFont(),
  ]);

  const display = font ? "Bebas" : "sans-serif";
  const posters = recap.topRated.filter((f) => f.posterUrl?.startsWith("https://")).slice(0, 5);
  const stats = [
    { label: "FILMS", value: String(recap.films), color: CORAL },
    { label: "HOURS", value: String(recap.hours), color: CYAN },
    { label: "AVG RATING", value: recap.avgRating ?? "—", color: GOLD },
  ];
  const maxMonth = Math.max(1, ...recap.byMonth);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: `radial-gradient(circle at 15% 0%, #3a1450 0%, ${BG} 55%)`,
          color: TEXT,
          padding: "72px 72px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, color: MUTED }}>
          <div style={{ width: 28, height: 28, borderRadius: 8, background: `linear-gradient(135deg, #e0245e, #7b3cff)` }} />
          <span style={{ fontFamily: display, fontSize: 40, color: TEXT, letterSpacing: 2 }}>CINEJOURNAL</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", marginTop: 56 }}>
          <span style={{ fontSize: 34, color: MUTED }}>
            {user?.displayName ?? "My"}
            {user?.displayName ? "'s" : ""} year in film
          </span>
          <span
            style={{
              fontFamily: display,
              fontSize: 260,
              lineHeight: 0.9,
              color: CORAL,
            }}
          >
            {year}
          </span>
        </div>

        <div style={{ display: "flex", gap: 24, marginTop: 40 }}>
          {stats.map((s) => (
            <div
              key={s.label}
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: "24px 28px",
                borderRadius: 20,
                background: "rgba(255,255,255,0.06)",
                borderTop: `6px solid ${s.color}`,
              }}
            >
              <span style={{ fontSize: 22, color: MUTED, letterSpacing: 3 }}>{s.label}</span>
              <span style={{ fontFamily: display, fontSize: 96, lineHeight: 1, color: s.color }}>{s.value}</span>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 120, marginTop: 40 }}>
          {recap.byMonth.map((count, i) => (
            <div key={i} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 8 }}>
              <div
                style={{
                  width: "100%",
                  height: Math.max(6, (count / maxMonth) * 92),
                  borderRadius: 6,
                  background: count === maxMonth ? CORAL : "rgba(163,157,199,0.35)",
                }}
              />
              <span style={{ fontSize: 18, color: MUTED }}>{"JFMAMJJASOND"[i]}</span>
            </div>
          ))}
        </div>

        {posters.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", marginTop: 44 }}>
            <span style={{ fontSize: 24, color: MUTED, letterSpacing: 3, marginBottom: 16 }}>MY TOP {posters.length}</span>
            <div style={{ display: "flex", gap: 18 }}>
              {posters.map((f) => (
                // eslint-disable-next-line @next/next/no-img-element -- rendered by Satori, not the browser
                <img
                  key={f.id}
                  src={f.posterUrl!}
                  width={176}
                  height={264}
                  style={{ borderRadius: 14, objectFit: "cover" }}
                  alt=""
                />
              ))}
            </div>
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", marginTop: "auto", fontSize: 26, color: MUTED }}>
          <span>{recap.topGenres[0] ? `Top genre: ${recap.topGenres[0].name}` : ""}</span>
          <span>{user?.username ? `@${user.username}` : ""}</span>
        </div>
      </div>
    ),
    {
      width: 1080,
      height: 1350,
      fonts: font ? [{ name: "Bebas", data: font, weight: 400, style: "normal" }] : undefined,
      headers: { "Cache-Control": "private, no-store" },
    }
  );
}
