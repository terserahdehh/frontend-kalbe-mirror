import { NextResponse } from "next/server"
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET(req: Request) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const resp = await fetch(`${DJANGO_BASE}/dashboard/recent-features/`, {
    method: "GET",
    headers: {
      "Accept": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
    redirect: "manual",
  })

  const text = await resp.text()

  const out = new NextResponse(text, {
    status: resp.status,
    headers: { "Content-Type": resp.headers.get("content-type") || "application/json" },
  })
  return out
} 