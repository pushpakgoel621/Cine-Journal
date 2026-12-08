import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { readPreferences } from "@/lib/preferences";
import NavLinks from "@/components/nav/NavLinks";
import SignOutButton from "@/components/nav/SignOutButton";
import { EntryDialogProvider } from "@/components/logging/EntryDialogProvider";
import Avatar from "@/components/Avatar";
import ThemeSync from "@/components/ThemeSync";

export default async function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const user = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { displayName: true, username: true, image: true, preferences: true },
  });
  if (!user) {
    redirect("/login");
  }
  const { customTags = [], theme } = readPreferences(user.preferences);

  return (
    <EntryDialogProvider initialCustomTags={customTags}>
      <ThemeSync savedTheme={theme} />
      <div className="app-layout">
        <aside className="sidebar">
          <Link href="/dashboard" className="brand">
            <span className="brand-name">CineJournal</span>
            <span className="brand-tagline">A film diary</span>
          </Link>
          <nav className="sidebar-nav" aria-label="Main">
            <NavLinks variant="sidebar" />
          </nav>
          <div className="sidebar-footer">
            <Link href="/profile" className="sidebar-user">
              <Avatar src={user.image} name={user.displayName} size="sm" />
              <span className="sidebar-user-text">
                <span className="sidebar-user-name">{user.displayName}</span>
                {user.username && <span className="sidebar-user-handle">@{user.username}</span>}
              </span>
            </Link>
            <SignOutButton className="sidebar-signout" />
          </div>
        </aside>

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
