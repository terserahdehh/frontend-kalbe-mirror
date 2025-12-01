import {  NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

export const dynamic = 'force-dynamic'

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;
const DJANGO_PATH = process.env.DJANGO_OCR_PATH || "/ocr/";
const FILE_FIELD  = process.env.DJANGO_FILE_FIELD || "pdf";

export async function GET() {
  return NextResponse.json({ 
    DJANGO_BASE: process.env.DJANGO_BASE_URL || "NOT SET",
    DJANGO_PATH: process.env.DJANGO_OCR_PATH || "NOT SET",
    FILE_FIELD: process.env.DJANGO_FILE_FIELD || "NOT SET"
  });
}

export async function POST(req: NextRequest) {
  try {
    const form = await req.formData();
    const uploaded = form.get("pdf") as File | null;   // your frontend sends "pdf"
    if (!uploaded) {
      return NextResponse.json({ error: "No file" }, { status: 400 });
    }

    // Build a new multipart form with the field name Django expects
    const forward = new FormData();
    forward.append(FILE_FIELD, uploaded, uploaded.name);

    const cookieStore = await cookies();
    const sid = cookieStore.get("kscan_sessionid")?.value;
    const csrfToken = req.cookies.get("csrftoken")?.value ?? "";

    const resp = await fetch(`${DJANGO_BASE}${DJANGO_PATH}`, {
      method: "POST",
      headers: {
        "X-CSRFToken": csrfToken,
        "Cookie": `sessionid=${sid || ""}`,  
      },
      body: forward,
      // If your Django is same machine but different port, no need for CORS headers when proxying server-to-server
    });

    // Django sometimes returns 200 with {"error": "..."} on invalid PDF.
    const data = await resp.json();

    // Pass through exactly what Django returned so your UI shows full structure
    return NextResponse.json(data, { status: resp.status });
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
