import { NextResponse } from "next/server";

const UPSTREAM =
  process.env.DJANGO_OTP_REQUEST_URL ??
  "http://localhost:8000/accounts/password-reset/otp/request/";

export async function POST(req: Request) {
  try {
    const payload = await req.json();
    const r = await fetch(UPSTREAM, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const text = await r.text();
    try { return NextResponse.json(JSON.parse(text), { status: r.status }); }
    catch { return new NextResponse(text, { status: r.status }); }
  } catch (err: any) {
    return NextResponse.json(
      { error: "Upstream unavailable", detail: String(err?.message || err) },
      { status: 502 }
    );
  }
}
