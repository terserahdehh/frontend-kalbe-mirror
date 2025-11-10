// app/api/annotations/route.ts
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const DJANGO_ANN_PATH = "/api/v1/annotations/"; // your Django annotations view

if (!DJANGO_BASE) {
  throw new Error(
    "DJANGO_BASE_URL belum diset. Tambahkan di .env.local, contoh: DJANGO_BASE_URL=http://localhost:8000"
  );
}

// helper to build Cookie + CSRF from Next’s cookies
async function buildAuthHeaders() {
  const cookieStore = await cookies();
  const sid =
    cookieStore.get("kscan_sessionid")?.value ||
    cookieStore.get("sessionid")?.value;
  const csrf = cookieStore.get("csrftoken")?.value;

  const cookieHeaderParts: string[] = [];
  if (sid) cookieHeaderParts.push(`sessionid=${sid}`);
  if (csrf) cookieHeaderParts.push(`csrftoken=${csrf}`);
  const cookieHeader = cookieHeaderParts.join("; ");

  return { cookieHeader, csrf };
}

// ========== LIST (GET) & also GET by doc/patient ==========
// /api/annotations?document=1&patient=2
export async function GET(req: NextRequest) {
  const { cookieHeader } = await buildAuthHeaders();
  const qs = req.nextUrl.search; // keep all query params

  const resp = await fetch(`${DJANGO_BASE}${DJANGO_ANN_PATH}${qs}`, {
    headers: {
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    cache: "no-store",
  });

  const text = await resp.text();
  const out = new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") || "application/json",
    },
  });

  const setCookie = resp.headers.get("set-cookie");
  if (setCookie) out.headers.set("set-cookie", setCookie);

  return out;
}

// ========== CREATE (POST) ==========
// body: { document, patient, label, drawing_data }
export async function POST(req: NextRequest) {
  const { cookieHeader, csrf } = await buildAuthHeaders();
  const body = await req.text();

  const resp = await fetch(`${DJANGO_BASE}${DJANGO_ANN_PATH}`, {
    method: "POST",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      ...(csrf ? { "X-CSRFToken": csrf } : {}),
    },
    body,
  });

  const text = await resp.text();
  const out = new NextResponse(text, {
    status: resp.status,
    headers: {
      "Content-Type": resp.headers.get("content-type") || "application/json",
    },
  });

  const setCookie = resp.headers.get("set-cookie");
  if (setCookie) out.headers.set("set-cookie", setCookie);

  return out;
}

// ========== DELETE (in this single file) ==========
// we make it: DELETE /api/annotations?id=123
export async function DELETE(req: NextRequest) {
  const id = req.nextUrl.searchParams.get("id");
  if (!id) {
    return NextResponse.json(
      { error: "Missing ?id= in query for DELETE" },
      { status: 400 }
    );
  }

  const { cookieHeader, csrf } = await buildAuthHeaders();

  const resp = await fetch(`${DJANGO_BASE}${DJANGO_ANN_PATH}${id}/`, {
    method: "DELETE",
    headers: {
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
      ...(csrf ? { "X-CSRFToken": csrf } : {}),
    },
  });

  // Django usually returns 204 for delete
  return new NextResponse(null, { status: resp.status });
}
