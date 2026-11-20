import { getToken } from "next-auth/jwt";
import { NextRequest, NextResponse } from "next/server";
import { hasUser } from "@/server/services/auth";

const LOGIN = "/login";
const SETUP = "/setup";
const DASHBOARD = "/dashboard";

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|favicon.ico|uploads/|.*\\..*).*)"],
};

/**
 * Route protection (replaces middleware.ts in Next.js 16).
 *
 * - No user in the database → /setup.
 *   Logged in but no user yet → /login.
 *   Otherwise every page except /login and /setup requires a session.
 *   Only the session cookie is inspected here (optimistic check); DB access is
 *   limited to a single existence check so Proxy stays cheap per request.
 */
export default async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const userExists = await hasUser();
  const token = await getToken({
    req: request,
    secret: process.env.AUTH_SECRET,
  });

  if (!userExists) {
    if (pathname === SETUP || pathname === LOGIN) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL(SETUP, request.url));
  }

  if (pathname === SETUP) {
    return NextResponse.redirect(new URL(LOGIN, request.url));
  }

  if (!token) {
    if (pathname === LOGIN) {
      return NextResponse.next();
    }
    return NextResponse.redirect(new URL(LOGIN, request.url));
  }

  if (pathname === LOGIN || pathname === "/") {
    return NextResponse.redirect(new URL(DASHBOARD, request.url));
  }

  return NextResponse.next();
}
