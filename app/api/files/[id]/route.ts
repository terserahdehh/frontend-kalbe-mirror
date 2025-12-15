import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function DELETE(request: Request, { params }: { params: any }) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const resolvedParams = await params;
  const resp = await fetch(`${DJANGO_BASE}/dataset/files/${resolvedParams.id}/`, {
    method: "DELETE",
    headers: {
      "Accept": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
    redirect: "manual",
  });

  if (resp.status === 204) {
    // 204 must not have a body
    return new Response(null, {
      status: 204,
    });
  }

  // For other status codes (e.g., 200), return body as JSON
  const body = await resp.text();
  return new Response(body, {
    status: resp.status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
