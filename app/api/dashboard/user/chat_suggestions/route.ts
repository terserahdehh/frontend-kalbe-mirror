import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/`, {
    headers: {
      "Accept": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
  });

  const body = await resp.text();
  return new Response(body, {
    status: resp.status,
    headers: { "Content-Type": "application/json" },
  });
}

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;
  const body = await req.text();

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    body,
  });

  const responseBody = await resp.text();
  return new Response(responseBody, {
    status: resp.status,
    headers: { "Content-Type": "application/json" },
  });
}