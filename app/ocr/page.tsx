// app/ocr/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OcrClient from "./OcrClient";

const DJANGO_BASE_URL =
  process.env.DJANGO_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "";

export default async function Page() {
  const jar = await cookies();

  // try both cookie names
  const sessCookie =
    jar.get("kscan_sessionid") || // custom name
    jar.get("sessionid");         // django default

  if (!sessCookie) {
    redirect("/kalbe");
  }

  // we need to send the SAME name to Django that it uses
  const cookieName = jar.get("kscan_sessionid") ? "kscan_sessionid" : "sessionid";

  try {
    const res = await fetch(`${DJANGO_BASE_URL}/auth/api/protected-endpoint/`, {
      headers: {
        cookie: `${cookieName}=${sessCookie.value}`,
      },
      cache: "no-store",
    });

    if (!res.ok) {
      redirect("/kalbe");
    }
  } catch {
    redirect("/kalbe");
  }

  return <OcrClient />;
}
