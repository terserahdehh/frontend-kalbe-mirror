import { NextResponse } from "next/server"

const DB_SAVE_PATH = "/save-to-database/create/"

export async function POST(req: Request) {
  try {
    const DJANGO_BASE = process.env.DJANGO_BASE_URL
      if (!DJANGO_BASE) {
      throw new Error("DJANGO_BASE_URL not defined")
    }
    const body = await req.json()

    const payload = {
      name: body.name || "ocr-extraction",
      source_json: body.source_json || body.data || {},
    }

    const resp = await fetch(`${DJANGO_BASE}${DB_SAVE_PATH}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
    })

    if (!resp.ok) {
      const errorText = await resp.text()
      return NextResponse.json({ error: errorText || "Database save failed" }, { status: resp.status })
    }

    const result = await resp.json()

    return NextResponse.json(result, { status: 200 })
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}
