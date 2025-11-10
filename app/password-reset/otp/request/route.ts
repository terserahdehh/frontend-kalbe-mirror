import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
if (!DJANGO_BASE) {
  throw new Error(
    "DJANGO_BASE_URL belum diset. Tambahkan di .env.local, contoh: DJANGO_BASE_URL=http://localhost:8000"
  );
}

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;
  const csrf = cookieStore.get("csrftoken")?.value;

  const cookieHeaderParts: string[] = [];
  if (sid) cookieHeaderParts.push(`sessionid=${sid}`);
  if (csrf) cookieHeaderParts.push(`csrftoken=${csrf}`);
  const cookieHeader = cookieHeaderParts.join("; ");

  const body = await req.text();

  const resp = await fetch(
    `${DJANGO_BASE}/accounts/password-reset/otp/request/`,
    {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        ...(cookieHeader ? { Cookie: cookieHeader } : {}),
        ...(csrf ? { "X-CSRFToken": csrf } : {}),
      },
      body,
      cache: "no-store",
      redirect: "manual",
    }
  );

  const text = await resp.text();

  const out = new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type":
        resp.headers.get("content-type") || "application/json",
    },
  });

  const setCookie = resp.headers.get("set-cookie");
  if (setCookie) {
    out.headers.set("set-cookie", setCookie);
  }

  return out;
}
