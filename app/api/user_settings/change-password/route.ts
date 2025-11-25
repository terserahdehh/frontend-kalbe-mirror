import { NextResponse } from "next/server"
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: Request) {
  try {
    const body = await req.json()
    
    // Get session cookie using Next.js cookies helper (same as recent-features)
    const cookieStore = await cookies();
    const sid = cookieStore.get("kscan_sessionid")?.value;
    
    // Get CSRF token first 
    const csrfResp = await fetch(`${DJANGO_BASE}/api/csrf/`, { method: "GET" })
    const csrfSetCookie = csrfResp.headers.get("set-cookie") || ""
    
    // Extract csrftoken value from Set-Cookie
    const csrfRegex = /csrftoken=([^;]+)/i
    const m = csrfRegex.exec(csrfSetCookie)
    const csrftoken = m ? decodeURIComponent(m[1]) : ""
    
    // Build cookie string with session and CSRF token
    let cookieHeader = "";
    if (sid) {
      cookieHeader = `sessionid=${sid}`;
    }
    if (csrfSetCookie) {
      cookieHeader += (cookieHeader ? "; " : "") + csrfSetCookie;
    }
    
    // Forward the request to Django with CSRF protection
    const response = await fetch(`${DJANGO_BASE}/api/user-settings/change-password/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Cookie": cookieHeader,
        "X-CSRFToken": csrftoken,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
    })

    const data = await response.text()
    
    return new NextResponse(data, {
      status: response.status,
      headers: { 
        "Content-Type": response.headers.get("content-type") || "application/json" 
      },
    })
  } catch (error) {
    console.error("Password change API error:", error)
    return NextResponse.json(
      { 
        error: "Internal server error",
        message: "An unexpected error occurred. Please try again later."
      },
      { status: 500 }
    )
  }
}