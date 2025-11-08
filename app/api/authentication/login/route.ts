import { NextResponse } from "next/server"

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: Request) {
  const { username, password } = await req.json()
  
  const csrfResp = await fetch(`${DJANGO_BASE}/api/csrf/`, { method: "GET" })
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
    redirect: "manual",
  })
  
  const text = await loginResp.text()
  
  const out = new NextResponse(text, {
    status: loginResp.status,
    headers: { "Content-Type": loginResp.headers.get("content-type") || "application/json" },
  })
  
  const sessionSetCookie = loginResp.headers.get("set-cookie")
  if (sessionSetCookie) {
    out.headers.set("set-cookie", sessionSetCookie)
  }
  
  return out
}