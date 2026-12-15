import { middlewareAuth as auth } from "@/lib/auth.config";
import { NextResponse } from "next/server";

// Pages that need a signed-in user. Each page and API route also checks the
// session itself; this only redirects early, before any rendering.
const PROTECTED_PAGES = [
  "/dashboard",
  "/library",
  "/watchlist",
  "/diary",
  "/discover",
  "/film",
  "/recap",
  "/my-list",
  "/profile",
];
const PROTECTED_API = ["/api/watchlogs", "/api/upload", "/api/user", "/api/tmdb", "/api/films"];
const AUTH_PAGES = ["/login", "/signup"];

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const isLoggedIn = !!req.auth;

  if (!isLoggedIn && PROTECTED_PAGES.some((p) => pathname.startsWith(p))) {
    const loginUrl = new URL("/login", req.nextUrl.origin);
    loginUrl.searchParams.set("callbackUrl", pathname + search);
    return NextResponse.redirect(loginUrl);
  }

  if (!isLoggedIn && PROTECTED_API.some((p) => pathname.startsWith(p))) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (isLoggedIn && AUTH_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", req.nextUrl.origin));
  }

  return NextResponse.next();
});

export const config = {
  matcher: [
    "/dashboard/:path*",
    "/library/:path*",
    "/watchlist/:path*",
    "/diary/:path*",
    "/discover/:path*",
    "/film/:path*",
    "/series/:path*",
    "/recap/:path*",
    "/my-list/:path*",
    "/profile/:path*",
    "/api/watchlogs/:path*",
    "/api/upload/:path*",
    "/api/user/:path*",
    "/api/tmdb/:path*",
    "/api/films/:path*",
    "/login",
    "/signup",
  ],
};
