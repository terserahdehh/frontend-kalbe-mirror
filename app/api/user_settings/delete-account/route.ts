import { NextRequest, NextResponse } from 'next/server';
import { cookies } from "next/headers";

const DJANGO_BASE_URL = process.env.DJANGO_BASE_URL || 'http://localhost:8000';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // Get session cookie using Next.js cookies helper (same as recent-features)
    const cookieStore = await cookies();
    const sid = cookieStore.get("kscan_sessionid")?.value;
    
    // Get CSRF token first 
    const csrfResp = await fetch(`${DJANGO_BASE_URL}/api/csrf/`, { method: "GET" })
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
    
    // Make request to Django backend
    const response = await fetch(`${DJANGO_BASE_URL}/api/user-settings/delete-account/`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Cookie': cookieHeader,
        'X-CSRFToken': csrftoken,
      },
      body: JSON.stringify(body),
      cache: "no-store",
      redirect: "manual",
    });

    const data = await response.text();

    // Return the Django response
    return new NextResponse(data, {
      status: response.status,
      headers: { 
        "Content-Type": response.headers.get("content-type") || "application/json" 
      },
    });
  } catch (error) {
    console.error('Delete account API error:', error);
    return NextResponse.json(
      { error: 'Internal server error', message: 'Failed to process request' },
      { status: 500 }
    );
  }
}