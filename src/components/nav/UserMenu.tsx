"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Avatar from "@/components/Avatar";
import Icon from "@/components/Icon";
import { signOutAction } from "@/app/actions/auth";

/** Avatar button with a small menu: profile, lists, year in review, sign out. */
export default function UserMenu({
  name,
  username,
  image,
  year,
}: {
  name: string;
  username: string | null;
  image: string | null;
  year: number;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const pathname = usePathname();

  // Close when navigating, clicking elsewhere or pressing Escape.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="user-menu" ref={ref}>
      <button
        type="button"
        className="user-menu-btn"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen((v) => !v)}
      >
        <Avatar src={image} name={name} size="sm" />
        <span className="visually-hidden">Account menu</span>
        <Icon name="chevronDown" size={16} className="user-menu-caret" />
      </button>
      {open && (
        <div id={menuId} className="user-menu-panel">
          <div className="user-menu-head">
            <span className="user-menu-name">{name}</span>
            {username && <span className="user-menu-handle">@{username}</span>}
          </div>
          <Link href="/profile" className="user-menu-item">
            <Icon name="user" size={18} /> Profile &amp; settings
          </Link>
          <Link href="/my-list" className="user-menu-item">
            <Icon name="list" size={18} /> My lists
          </Link>
          <Link href={`/recap/${year}`} className="user-menu-item">
            <Icon name="sparkle" size={18} /> Your {year} in film
          </Link>
          {username && (
            <Link href={`/u/${username}`} className="user-menu-item">
              <Icon name="globe" size={18} /> Public profile
            </Link>
          )}
          <form action={signOutAction}>
            <button type="submit" className="user-menu-item user-menu-signout">
              <Icon name="logout" size={18} /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
