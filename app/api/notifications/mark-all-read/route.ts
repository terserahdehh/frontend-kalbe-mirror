import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST() {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const resp = await fetch(`${DJANGO_BASE}/notification/mark-all-read/`, {
    method: "POST",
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
