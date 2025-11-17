// app/ocr/page.tsx
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import OcrClient from "./OcrClient";

const DJANGO_BASE_URL =
  process.env.DJANGO_BASE_URL || process.env.NEXT_PUBLIC_BACKEND_URL || "";

export default async function Page() {
  const jar = await cookies();

  const kscanSess = jar.get("kscan_sessionid");
  const djangoSess = jar.get("sessionid");
  const csrfCookie = jar.get("csrftoken");

  console.log("[OCR PAGE] Cookies found:", {
    kscan_sessionid: kscanSess ? "✅ present" : "❌ missing",
    sessionid: djangoSess ? "✅ present" : "❌ missing",
    csrftoken: csrfCookie ? "✅ present" : "❌ missing",
  });

  // pick whichever exists
  const sessCookie = kscanSess || djangoSess;
  if (!sessCookie) {
    console.log("[OCR PAGE] No session cookie found → redirecting to /kalbe");
    redirect("/kalbe");
  }

  // IMPORTANT PART:
  // Django expects the cookie name it is configured for.
  // If your browser stores it as kscan_sessionid on the Next domain,
  // we still send it to Django as sessionid=... (like your proxy route does).
  const djangoCookieHeader =
    djangoSess
      ? `sessionid=${djangoSess.value}`
      : `sessionid=${kscanSess!.value}`;

  try {
    const checkUrl = `${DJANGO_BASE_URL}/auth/api/protected-endpoint/`;
    const res = await fetch(checkUrl, {
      headers: {
        // send to Django as sessionid=...
        cookie: djangoCookieHeader,
      },
      cache: "no-store",
    });

    console.log("[OCR PAGE] Django auth check:", {
      url: checkUrl,
      sentCookie: djangoCookieHeader,
      status: res.status,
      ok: res.ok,
    });

    if (!res.ok) {
      console.log("[OCR PAGE] Session not valid in Django → redirecting to /kalbe");
      redirect("/kalbe");
    }

    const text = await res.text();
    console.log("[OCR PAGE] Auth check response body:", text);
  } catch (err) {
    console.error("[OCR PAGE] Error checking session with Django:", err);
    redirect("/kalbe");
  }

  console.log("[OCR PAGE] ✅ User is logged in. Rendering OcrClient.");
  return <OcrClient />;
}
