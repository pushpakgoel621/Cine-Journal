"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import Icon, { type IconName } from "@/components/Icon";

const LINKS: { href: string; label: string; icon: IconName; matches?: string[] }[] = [
  { href: "/dashboard", label: "Home", icon: "home", matches: ["/recap"] },
  { href: "/library", label: "Library", icon: "library", matches: ["/watchlist", "/diary", "/my-list", "/lists"] },
  { href: "/discover", label: "Discover", icon: "compass", matches: ["/film"] },
];

function isActive(pathname: string, href: string, matches: string[] = []) {
  return [href, ...matches].some((p) => pathname === p || pathname.startsWith(`${p}/`));
}

/** Header links on desktop, a bottom bar on phones. The current page is marked. */
export default function NavLinks({ variant }: { variant: "top" | "bottom" }) {
  const pathname = usePathname();

  return (
    <>
      {LINKS.map((link) => {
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
