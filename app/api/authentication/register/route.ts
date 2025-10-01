import { NextResponse } from "next/server"

export async function POST(req: Request) {
  const body = await req.json()
  const r = await fetch("http://127.0.0.1:8000/auth/register/", {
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