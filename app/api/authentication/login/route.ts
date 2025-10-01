// app/api/login/route.ts
import { NextResponse } from "next/server"

const DJANGO = (process.env.NEXT_PUBLIC_API_BASE || "http://localhost:8000").replace(/\/+$/, "")

export async function POST(req: Request) {
  const { username, password } = await req.json()

  // 1) Fetch CSRF from Django (sets csrftoken in Set-Cookie)
  const csrfResp = await fetch(`${DJANGO}/api/csrf/`, { method: "GET" })
  const csrfSetCookie = csrfResp.headers.get("set-cookie") || ""

  // Extract csrftoken value from Set-Cookie (very simple parser)
  const m = csrfSetCookie.match(/csrftoken=([^;]+)/i)
  const csrftoken = m ? decodeURIComponent(m[1]) : ""

  // 2) Send login with CSRF cookie + header
  const loginResp = await fetch(`${DJANGO}/auth/login/`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Accept": "application/json",
      // Send the csrftoken cookie we just received
      "Cookie": csrfSetCookie,
      // And the header Django checks
      "X-CSRFToken": csrftoken,
    },
    body: JSON.stringify({ username, password }),
    redirect: "manual",
  })

  const text = await loginResp.text()

  // 3) Forward Django session cookie to the browser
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
