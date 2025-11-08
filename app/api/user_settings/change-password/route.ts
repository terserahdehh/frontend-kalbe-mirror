import { NextResponse } from "next/server"

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: Request) {
  try {
    const body = await req.json()
    
    // Get cookies from the incoming request
    const browserCookies = req.headers.get("cookie") || ""
    
    // Get CSRF token first 
    const csrfResp = await fetch(`${DJANGO_BASE}/api/csrf/`, { method: "GET" })
    const csrfSetCookie = csrfResp.headers.get("set-cookie") || ""
    
    // Extract csrftoken value from Set-Cookie
    const csrfRegex = /csrftoken=([^;]+)/i
    const m = csrfRegex.exec(csrfSetCookie)
    const csrftoken = m ? decodeURIComponent(m[1]) : ""
    
    // Combine browser cookies with CSRF cookie
    const allCookies = browserCookies + (browserCookies ? "; " : "") + csrfSetCookie
    
    // Forward the request to Django with CSRF protection
    const response = await fetch(`${DJANGO_BASE}/api/user-settings/change-password/`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Cookie": allCookies, // Forward all cookies including session
        "X-CSRFToken": csrftoken,
      },
      body: JSON.stringify(body),
      credentials: "include",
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