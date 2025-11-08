import { NextResponse, type NextRequest } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const SESSION_CHECK_PATH = "/auth/api/protected-endpoint/";

const PROTECTED_PREFIXES = [
    "/dashboard", 
    "/ocr", 
    "/annotate",
];

function isProtected(p: string) {
  return PROTECTED_PREFIXES.some((pref) => p.startsWith(pref));
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  
  const needsAuthCheck = isProtected(pathname) || pathname === "/" || pathname === "/login";
  let isLoggedIn = false;

  if (needsAuthCheck) {
    const r = await fetch(`${DJANGO_BASE}${SESSION_CHECK_PATH}`, { 
      method: "GET",
      headers: {
        cookie: req.headers.get("cookie") || "",
        accept: "application/json",
      },
      cache: "no-store",
    });
    
    isLoggedIn = r.ok;
  }

  if (isLoggedIn && (pathname === "/" || pathname === "/authentication/login")) {
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = search;
    return NextResponse.redirect(url);
  }

  if (!isLoggedIn && isProtected(pathname)) {
    const url = req.nextUrl.clone();
    url.pathname = "/authentication/login";
    url.search = `?next=${encodeURIComponent(pathname + (search || ""))}`;
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/:path*"],
};