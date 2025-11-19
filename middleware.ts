import { NextResponse, type NextRequest } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const SESSION_CHECK_PATH = "/auth/api/protected-endpoint/";

const PROTECTED_PREFIXES = [
    "/dashboard", 
    "/ocr", 
    "/annotate",
    '/user_settings',
    '/chatbot',
    "/notifications",
    "/files",
    "/predict",
];

function isProtected(p: string) {
  return PROTECTED_PREFIXES.some((pref) => p.startsWith(pref));
}

async function checkSessionWithDjango(sessionId: string): Promise<boolean> {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), 3500);

  try {
    const r = await fetch(`${DJANGO_BASE}${SESSION_CHECK_PATH}`, {
      method: "GET",
      headers: {
        cookie: `sessionid=${sessionId}`,
        accept: "application/json",
      },
      cache: "no-store",
      signal: ac.signal,
    });
    return r.ok;
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  
  const needsAuthCheck = isProtected(pathname) || pathname === "/" || pathname === "/login" || pathname === "/authentication/login";
  let isLoggedIn = false;

  if (needsAuthCheck) {
    const mirrored = req.cookies.get("kscan_sessionid")?.value;
    
    if (!mirrored) {
      isLoggedIn = false;
    } else if (isProtected(pathname)) {
      // Validate only for protected pages
      isLoggedIn = await checkSessionWithDjango(mirrored);
    } else {
      // For non-protected pages, check if session is valid
      isLoggedIn = await checkSessionWithDjango(mirrored);
    }
  }
  console.log("🔐 Final isLoggedIn value:", isLoggedIn);
  console.log("📍 Pathname:", pathname);

  if (isLoggedIn && (pathname === "/" || pathname === "/authentication/login")) {
    console.log("➡️ REDIRECT: Logged in user to dashboard");
    const url = req.nextUrl.clone();
    url.pathname = "/dashboard";
    url.search = search;
    return NextResponse.redirect(url);
  }

  if (!isLoggedIn && isProtected(pathname)) {
    console.log("➡️ REDIRECT: Not logged in, send to login");
    const url = req.nextUrl.clone();
    url.pathname = "/authentication/login";
    url.search = `?next=${encodeURIComponent(pathname + (search || ""))}`;
    return NextResponse.redirect(url);
  }

  console.log("✅ ALLOW: Request proceeds");
  return NextResponse.next();
}

export const config = {
  matcher: [
    // Match all app routes that may need auth
    "/",
    "/dashboard/:path*",
    "/ocr/:path*",
    "/annotate/:path*",
    "/chatbot/:path*",
    "/user_settings/:path*",
    "/authentication/:path*",
    "/notifications/:path*",
    "/files/:path*",
    "/predict/:path*",
  ],
};
