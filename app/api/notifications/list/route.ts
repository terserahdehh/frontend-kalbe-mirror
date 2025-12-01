import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET(request: Request) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const url = new URL(request.url);
  const page = url.searchParams.get('page') || '1';

  const resp = await fetch(`${DJANGO_BASE}/notification/list/?page=${page}`, {
    headers: {
      "Accept": "application/json",
      "Cookie": sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
    redirect: "manual",
  });

  const body = await resp.text();
  return new Response(body, {
    status: resp.status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}
