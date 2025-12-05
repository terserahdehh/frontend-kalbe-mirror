import { NextRequest, NextResponse } from "next/server";
import { buildDjangoHeaders, DJANGO_BASE } from "../../../../_utils";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sid: string }> },
) {
  const { sid } = await params;
  const headers = await buildDjangoHeaders({ Accept: "application/json" });
  const resp = await fetch(`${DJANGO_BASE}/api/chat/sessions/${sid}/messages/list/`, {
    method: "GET",
    headers,
  });

  return new NextResponse(await resp.text(), {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") ?? "application/json",
    },
  });
}
