import { NextResponse } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

const UPSTREAM =
  process.env.DJANGO_OTP_CONFIRM_URL ??
  `${DJANGO_BASE}/accounts/password-reset/otp/confirm/`;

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
