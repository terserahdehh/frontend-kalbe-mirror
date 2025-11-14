import { NextResponse } from "next/server";
import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function POST() {
  await fetch(`${DJANGO_BASE}/auth/logout/`, { method: "POST" }).catch(() => {});

  const cookieStore = await cookies();

  cookieStore.set("kscan_sessionid", "", {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return new NextResponse(null, { status: 204 });
}