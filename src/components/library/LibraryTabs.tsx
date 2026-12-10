"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/Icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/library", label: "All films", icon: "library" },
  { href: "/watchlist", label: "Watchlist", icon: "bookmark" },
  { href: "/my-list", label: "Lists", icon: "list" },
  { href: "/diary", label: "Diary", icon: "calendar" },
];

export default function LibraryTabs() {
  const pathname = usePathname();
  return (
    <nav className="library-tabs" aria-label="Library sections">
      {TABS.map((tab) => {
        // A single list (/lists/…) belongs to the Lists tab.
        const active = pathname === tab.href || (tab.href === "/my-list" && pathname.startsWith("/lists/"));
        return (
          <Link
            key={tab.href}
            href={tab.href}
            className={`library-tab ${active ? "is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            <Icon name={tab.icon} size={16} />
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
