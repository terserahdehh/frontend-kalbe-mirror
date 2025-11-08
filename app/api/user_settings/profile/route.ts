import { NextResponse } from "next/server"

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET(req: Request) {
  try {
    // Get cookies from the incoming request
    const cookies = req.headers.get("cookie") || ""
    
    // Get user profile endpoint
    const response = await fetch(`${DJANGO_BASE}/api/user-settings/profile/`, {
      method: "GET",
      headers: {
        "Accept": "application/json",
        "Cookie": cookies, // Forward browser cookies to Django
      },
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
    console.error("Profile fetch API error:", error)
    return NextResponse.json(
      { 
        error: "Internal server error",
        message: "Failed to fetch user profile."
      },
      { status: 500 }
    )
  }
}