// app/ocr/page.tsx (SERVER COMPONENT)
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import OcrClient from "./OcrClient"

const DJANGO_BASE_URL =
  process.env.DJANGO_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_URL || ""

export default async function Page() {
  // 1️⃣ Check for sessionid cookie first
  const jar = cookies()
  const sess = jar.get("sessionid")
  if (!sess) {
    redirect("/kalbe") // 🔁 redirect to homepage if not logged in
  }

  // 2️⃣ Verify the session cookie with Django
  try {
    const res = await fetch(`${DJANGO_BASE_URL}/auth/api/protected-endpoint/`, {
      headers: { cookie: `sessionid=${sess.value}` },
      cache: "no-store",
    })

    if (!res.ok) {
      redirect("/kalbe") // 🔁 redirect to homepage if verification fails
    }
  } catch {
    redirect("/kalbe") // 🔁 also fallback if fetch throws
  }

  // ✅ Authenticated — render client-side component
  return <OcrClient />
}
