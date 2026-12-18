import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function proxy(request: NextRequest) {
  const cookie = request.cookies.get("lingo_logged_in");
  const { pathname } = request.nextUrl;

  const allowedPaths = [
    "/get-started",
    "/survey",
    "/login",
    "/forgot-password",
    "/forgot-password/sent",
    "/callback",
    "/sw.js",
    "/manifest.webmanifest",
    "/offline.html",
  ];

  const isPublicPath = allowedPaths.includes(pathname);

  // If the path is not public and there is no cookie, redirect to /login
  if (!isPublicPath && !cookie) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  // If the path is public and the user is logged in, redirect them away from login/get-started to home
  // (but allow guests to open /login or /get-started to sign into an existing account).
  if (isPublicPath && cookie) {
    const isGuest = request.cookies.get("lingo_guest")?.value === "true";
    if (isGuest && pathname === "/survey") {
      const url = request.nextUrl.clone();
      url.pathname = "/learning-modes/chat";
      return NextResponse.redirect(url);
    }
    if (
      !isGuest &&
      (pathname === "/login" || pathname === "/get-started" || pathname === "/forgot-password")
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/";
      return NextResponse.redirect(url);
    }
  }

  return NextResponse.next();
}

// Config matching all paths except Next.js internals, API, public files
export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|Images|icons|screenshots|sw\\.js|manifest\\.webmanifest|offline\\.html|favicon\\.ico).*)",
  ],
};
