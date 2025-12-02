import { NextRequest, NextResponse } from "next/server";
import { buildDjangoHeaders, DJANGO_BASE } from "../../_utils";

type SidParams = { sid: string };

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<SidParams> },
) {
  const { sid } = await params;
  const body = await req.text();
  const headers = await buildDjangoHeaders({ "Content-Type": "application/json" });
  const resp = await fetch(`${DJANGO_BASE}/api/chat/sessions/${sid}/`, {
    method: "PATCH",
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<SidParams> },
) {
  const { sid } = await params;
  const headers = await buildDjangoHeaders();
  const resp = await fetch(`${DJANGO_BASE}/api/chat/sessions/${sid}/`, {
    method: "DELETE",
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
