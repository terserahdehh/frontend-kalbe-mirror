import { cookies } from "next/headers"
import type { NextRequest } from "next/server"

const DJANGO_BASE = process.env.DJANGO_BASE_URL!

function extractIdFromUrl(req: NextRequest): string {
  const url = new URL(req.url)
  const segments = url.pathname.split("/").filter(Boolean)
  // .../dashboard/user/chat-suggestions/[id]
  const id = segments[segments.length - 1]
  return id
}

export async function PUT(req: NextRequest) {
  const id = extractIdFromUrl(req)
  console.log("[API PUT] chat-suggestions id from URL:", id)

  const cookieStore = await cookies()
  const sid = cookieStore.get("kscan_sessionid")?.value
  const body = await req.text()

  console.log(
    "[API PUT] Forwarding to Django:",
    `${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`,
  )
  console.log("[API PUT] Body:", body)

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`, {
    method: "PUT",
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      Cookie: sid ? `sessionid=${sid}` : "",
    },
    body,
  })

  const responseBody = await resp.text()
  console.log("[API PUT] Django response:", resp.status, responseBody)

  return new Response(responseBody, {
    status: resp.status,
    headers: { "Content-Type": "application/json" },
  })
}

export async function DELETE(req: NextRequest) {
  const id = extractIdFromUrl(req)
  console.log("[API DELETE] chat-suggestions id from URL:", id)

  const cookieStore = await cookies()
  const sid = cookieStore.get("kscan_sessionid")?.value

  console.log(
    "[API DELETE] Forwarding to Django:",
    `${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`,
  )

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/${id}/`, {
    method: "DELETE",
    headers: {
      Cookie: sid ? `sessionid=${sid}` : "",
    },
  })

  console.log("[API DELETE] Django status:", resp.status)

  return new Response(null, {
    status: resp.status,
  })
}
