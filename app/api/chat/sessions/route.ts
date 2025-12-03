import { NextRequest, NextResponse } from "next/server";
import { buildDjangoHeaders, DJANGO_BASE } from "../_utils";

export async function GET() {
  const headers = await buildDjangoHeaders({ Accept: "application/json" });
  const resp = await fetch(`${DJANGO_BASE}/api/chat/sessions/`, {
    method: "GET",
    headers,
  });

  const text = await resp.text();
  const nextResp = new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") ?? "application/json",
    },
  });
  const setCookie = resp.headers.get("set-cookie");
  if (setCookie) nextResp.headers.append("set-cookie", setCookie);
  return nextResp;
}

export async function POST(req: NextRequest) {
  const body = await req.text();
  const headers = await buildDjangoHeaders({ "Content-Type": "application/json" });

  const resp = await fetch(`${DJANGO_BASE}/api/chat/sessions/`, {
    method: "POST",
    headers,
    body,
  });

  const text = await resp.text();
  const nextResp = new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") ?? "application/json",
    },
  });
  const setCookie = resp.headers.get("set-cookie");
  if (setCookie) nextResp.headers.append("set-cookie", setCookie);
  return nextResp;
}
