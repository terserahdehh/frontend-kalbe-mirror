import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;
  const body = await req.text();

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`, {
    method: "PUT",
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

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`, {
    method: "DELETE",
    headers: {
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
  });

  return new Response(null, {
    status: resp.status,
  });
}