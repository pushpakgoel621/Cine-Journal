import BrandMark from "@/components/BrandMark";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/db";
import { readPreferences } from "@/lib/preferences";
import { getTimeZone } from "@/lib/locale";
import { zonedParts } from "@/lib/dates";
import NavLinks from "@/components/nav/NavLinks";
import HeaderSearch from "@/components/nav/HeaderSearch";
import UserMenu from "@/components/nav/UserMenu";
import { EntryDialogProvider } from "@/components/logging/EntryDialogProvider";
import { LogFilmButton } from "@/components/dashboard/DashboardActions";
import TimeZoneSync from "@/components/TimeZoneSync";

/** The signed-in frame: header, navigation and the shared "log a film" dialog. */
export default async function AppShell({ userId, children }: { userId: string; children: React.ReactNode }) {
  const [user, timeZone] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { displayName: true, username: true, image: true, preferences: true },
    }),
    getTimeZone(),
  ]);
  if (!user) {
    redirect("/login");
  }
  const { customTags = [] } = readPreferences(user.preferences);
  const { year } = zonedParts(new Date(), timeZone);

  return (
    <EntryDialogProvider initialCustomTags={customTags}>
      <TimeZoneSync serverTimeZone={timeZone} />
      <div className="app-layout">
        <header className="app-header">
          <div className="app-header-inner">
            <Link href="/dashboard" className="brand" aria-label="CineJournal home">
              <BrandMark />
              <span className="brand-name">
                Cine<span>Journal</span>
              </span>
            </Link>
            <nav className="top-nav" aria-label="Main">
              <NavLinks variant="top" />
            </nav>
            <div className="app-header-tools">
              <HeaderSearch />
              <LogFilmButton className="btn btn-primary header-log-btn" />
              <UserMenu name={user.displayName} username={user.username} image={user.image} year={year} />
            </div>
          </div>
        </header>

        <main id="main" className="main-content">
          {children}
        </main>

        <nav className="bottom-nav" aria-label="Main">
          <NavLinks variant="bottom" />
        </nav>
      </div>
    </EntryDialogProvider>
  );
}
