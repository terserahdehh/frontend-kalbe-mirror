import { NextResponse } from "next/server"
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: Request) {
  const { username, password } = await req.json()

  // 1) Fetch CSRF from Django (sets csrftoken in Set-Cookie)
  const csrfResp = await fetch(`${DJANGO_BASE}/api/csrf/`, { 
    method: "GET",
    credentials: "include",
  })
  const csrfSetCookie = csrfResp.headers.get("set-cookie") || ""

  // Extract csrftoken value from Set-Cookie (very simple parser)
  const re = /csrftoken=([^;]+)/i;
  const m = re.exec(csrfSetCookie);
  const csrftoken = m ? decodeURIComponent(m[1]) : ""

  const loginResp = await fetch(`${DJANGO_BASE}/auth/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      "Cookie": csrfSetCookie,
      "X-CSRFToken": csrftoken,
    },
    body: JSON.stringify({ username, password }),
    credentials: "include",
    redirect: "manual",
  })

  const sessionSetCookie = loginResp.headers.get("set-cookie") || "";
  const sessionidMatch = /(?:^|;\s*)sessionid=([^;]+)/i.exec(sessionSetCookie);
  const sessionid = sessionidMatch?.[1];

  if (sessionid) {
    const cookieStore = await cookies();
    cookieStore.set("kscan_sessionid", sessionid, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 14,
    });
  }

  const contentType = loginResp.headers.get("content-type") || "application/json"
  const text = await loginResp.text()

  // If account is not verified, return special response
  // Check for various status codes that might indicate unverified account
  if (
    (loginResp.status === 403 || loginResp.status === 400 || loginResp.status === 401) && 
    (text.toLowerCase().includes("not verified") || 
     text.toLowerCase().includes("verify") || 
     text.toLowerCase().includes("email"))
  ) {
    return NextResponse.json(
      { 
        error: "Account not verified", 
        requiresVerification: true,
        username: username 
      },
      { status: 403 }
    );
  }

  return new NextResponse(text, {
    status: loginResp.status,
    headers: { "Content-Type": contentType },
  });
}