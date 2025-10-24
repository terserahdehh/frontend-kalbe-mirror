import { NextResponse } from "next/server"
import { saveToDatabase } from "@/app/lib/databaseClient"

export async function POST(req: Request) {
  try {
    const baseUrl = process.env.DJANGO_BASE_URL
    if (!baseUrl) throw new Error("Missing DJANGO_BASE_URL")

    const body = await req.json()
    const payload = {
      name: body.name || "ocr-extraction",
      source_json: body.source_json || body.data || {},
    }

    const result = await saveToDatabase(baseUrl, payload)
    return NextResponse.json(result)
  } catch (err: any) {
    return NextResponse.json({ error: String(err) }, { status: 500 })
  }
}