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
    const cookieHeader = req.headers.get("cookie") || "";
    
    try {
      console.log("🔍 Checking auth for:", pathname);
      console.log("🍪 Sending cookies:", cookieHeader);
      console.log("🎯 Django URL:", `${DJANGO_BASE}${SESSION_CHECK_PATH}`);
      
      const r = await fetch(`${DJANGO_BASE}${SESSION_CHECK_PATH}`, { 
        method: "GET",
        headers: {
          cookie: cookieHeader,
          accept: "application/json",
        },
        cache: "no-store",
      });
      
      console.log("📡 Django response status:", r.status);
      const body = await r.text();
      console.log("📄 Django response body:", body);
      
      isLoggedIn = r.ok;
    } catch (error) {
      console.error("❌ Fetch error:", error);
      isLoggedIn = false;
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
  matcher: ["/:path*"],
};