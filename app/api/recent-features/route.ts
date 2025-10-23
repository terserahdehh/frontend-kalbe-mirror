"use client"

const DJANGO_BASE = process.env.DJANGO_BASE

export async function GET() {
  const res = await fetch(`${DJANGO_BASE}/dashboard/recent-features/`, {
    credentials: "include",
    headers: { Accept: "application/json" },
  });
  const data = await res.json();
  return Response.json(data);
}