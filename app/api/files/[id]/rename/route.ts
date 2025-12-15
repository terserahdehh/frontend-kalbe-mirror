import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(request: Request, { params }: { params: any }) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const body = await request.text();

  const resolvedParams = await params;
  const resp = await fetch(`${DJANGO_BASE}/dataset/files/${resolvedParams.id}/rename/`, {
    method: "POST",
    headers: {
      "Accept": "application/json",
      "Content-Type": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    body: body,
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
