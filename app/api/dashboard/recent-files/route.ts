import { NextResponse } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET(req: Request) {
    // Forward the request to Django backend
    const resp = await fetch(`${DJANGO_BASE}/dashboard/recent-files/`, {
        method: "GET",
        headers: {
            "Accept": "application/json",
            // Forward cookies (including session)
            "Cookie": req.headers.get("cookie") || "",
        },
    });

    const text = await resp.text();

    // Forward response
    const out = new NextResponse(text, {
        status: resp.status,
        headers: { "Content-Type": resp.headers.get("content-type") || "application/json" },
    });
    return out;
}
