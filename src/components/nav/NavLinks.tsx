"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/Icon";

const LINKS: { href: string; label: string; icon: IconName; inBottomBar: boolean; matches?: string[] }[] = [
  { href: "/dashboard", label: "Home", icon: "home", inBottomBar: true, matches: ["/recap"] },
  { href: "/library", label: "Library", icon: "library", inBottomBar: true },
  { href: "/watchlist", label: "Watchlist", icon: "bookmark", inBottomBar: true },
  { href: "/diary", label: "Diary", icon: "calendar", inBottomBar: true },
  { href: "/my-list", label: "Lists", icon: "list", inBottomBar: false, matches: ["/lists"] },
  { href: "/discover", label: "Discover", icon: "compass", inBottomBar: true, matches: ["/film"] },
];

function isActive(pathname: string, href: string, matches: string[] = []) {
  return [href, ...matches].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Header links on desktop, a bottom bar on phones. The current page is marked. */
export default function NavLinks({ variant }: { variant: "top" | "bottom" }) {
  const pathname = usePathname();
  const links = variant === "bottom" ? LINKS.filter((l) => l.inBottomBar) : LINKS;

  return (
    <>
      {links.map((link) => {
        const active = isActive(pathname, link.href, link.matches);
        return (
          <Link
            key={link.href}
            href={link.href}
            className={`${variant}-link ${active ? "is-active" : ""}`}
            aria-current={active ? "page" : undefined}
          >
            {variant === "bottom" && <Icon name={link.icon} size={22} />}
            <span>{link.label}</span>
          </Link>
        );
      })}
    </>
  );
}
