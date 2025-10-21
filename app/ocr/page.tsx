// app/ocr/page.tsx (SERVER COMPONENT)
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import OcrClient from "./OcrClient"

const DJANGO_BASE_URL =
  process.env.DJANGO_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_URL || ""

export default async function Page() {
  const jar = cookies()
  const sess = (await jar).get("sessionid")
  if (!sess) {
    redirect("/kalbe") 
  }

  try {
    const res = await fetch(`${DJANGO_BASE_URL}/auth/api/protected-endpoint/`, {
      headers: { cookie: `sessionid=${sess.value}` },
      cache: "no-store",
    })

    if (!res.ok) {
      redirect("/kalbe") 
    }
  } catch {
    redirect("/kalbe") 
  }

  return <OcrClient />
}
