"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/Icon";

const LINKS: { href: string; label: string; short: string; icon: IconName; numeral: string }[] = [
  { href: "/dashboard", label: "Dashboard", short: "Home", icon: "home", numeral: "I." },
  { href: "/library", label: "Library", short: "Library", icon: "library", numeral: "II." },
  { href: "/my-list", label: "My Lists", short: "Lists", icon: "list", numeral: "III." },
  { href: "/profile", label: "Profile", short: "Profile", icon: "user", numeral: "IV." },
];

/** Sidebar links on desktop, bottom bar on phones. The current page is marked. */
export default function NavLinks({ variant }: { variant: "sidebar" | "bottom" }) {
  const pathname = usePathname();

  return (
    <>
      {LINKS.map((link) => {
        const isActive = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`${variant}-link ${isActive ? "is-active" : ""}`}
            aria-current={isActive ? "page" : undefined}
          >
            {/* The Traditional theme shows numerals, like a table of contents; Modern shows icons. */}
            <span className="nav-mark" aria-hidden="true">
              <Icon name={link.icon} className="nav-icon" />
              <span className="nav-numeral">{link.numeral}</span>
            </span>
            <span>{variant === "bottom" ? link.short : link.label}</span>
          </Link>
        );
      })}
    </>
  );
}
