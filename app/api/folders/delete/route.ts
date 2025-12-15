import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function DELETE(request: Request) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  // Read source_dir from incoming query parameters and forward it encoded
  const incomingUrl = new URL(request.url);
  const sourceDir = incomingUrl.searchParams.get("source_dir") || "";

  const resp = await fetch(`${DJANGO_BASE}/dataset/folders/delete/?source_dir=${encodeURIComponent(
    sourceDir
  )}`, {
    method: "DELETE",
    headers: {
      "Accept": "application/json",
      // No body for DELETE - backend reads from query string
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
    redirect: "manual",
  });

  const responseBody = await resp.text();
  return new Response(responseBody, {
    status: resp.status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
