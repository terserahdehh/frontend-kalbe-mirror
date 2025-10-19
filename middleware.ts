import { NextResponse, type NextRequest } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const SESSION_CHECK_PATH = "/auth/api/protected-endpoint/";

/** Public vs protected */
const PUBLIC_PATHS = ["/", "/login", "/register"];
const PROTECTED_PREFIXES = [
    "/dashboard", 
    "/ocr", 
    "/password-reset", 
    "/annotate"
];

function isProtected(p: string) {
  return PROTECTED_PREFIXES.some((pref) => p.startsWith(pref));
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Only check auth if needed (protected routes, landing, or login)
  const needsAuthCheck = isProtected(pathname) || pathname === "/" || pathname === "/login";

  let isLoggedIn = false;
  if (needsAuthCheck) {
    // Ask Django using your existing protected_endpoint.
    // Forward the incoming cookies so Django can read `sessionid`.
    const r = await fetch(`${DJANGO_BASE}${SESSION_CHECK_PATH}`, {
      method: "GET",
      headers: {
        cookie: req.headers.get("cookie") || "",
        accept: "application/json",
      },
      cache: "no-store",
    });
    // Your endpoint returns 200 when session has user_id/username, 401 otherwise.
    isLoggedIn = r.ok;
  }

  // If logged in and hitting landing or login, send to dashboard
  if (isLoggedIn && (pathname === "/" || pathname === "/authentication/login")) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = search;
    return NextResponse.redirect(url);
  }

  // If not logged in and hitting protected, send to login with ?next=
  if (!isLoggedIn && isProtected(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/authentication/login";
    url.search = `?next=${encodeURIComponent(pathname + (search || ""))}`;
    return NextResponse.redirect(url);
  }

  // Otherwise, allow
  return NextResponse.next();
}

export const config = {
  // Run for everything except the most common static asset paths
  matcher: ["/:path*"],
};