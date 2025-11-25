import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST(req: NextRequest) {
  // ❌ remove await — cookies() is synchronous
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  const formData = await req.formData();

  const resp = await fetch(`${DJANGO_BASE}/api/predict-csv/`, {
    method: "POST",
    body: formData,
    headers: {
      ...(sid ? { Cookie: `sessionid=${sid}` } : {}),
    },
    cache: "no-store",
    redirect: "manual",
  });

  const text = await resp.text();

  return new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") || "application/json",
    },
  });
}
