import { NextResponse } from "next/server"

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: Request) {
  const body = await req.json()
  const r = await fetch(`${DJANGO_BASE}/auth/verify-otp/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  })
  const data = await r.text()
  return new NextResponse(data, {
    status: r.status,
    headers: { "Content-Type": r.headers.get("content-type") || "application/json" },
  })
}