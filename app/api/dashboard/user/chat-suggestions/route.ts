import { cookies } from "next/headers";
import { NextRequest } from "next/server";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;

  console.log("[API] GET /api/dashboard/user/chat-suggestions -> proxy to Django");

  const resp = await fetch(`${DJANGO_BASE}/dashboard/api/chat-suggestions/`, {
    headers: {
      Accept: "application/json",
      Cookie: sid ? `sessionid=${sid}` : "",
    },
    cache: "no-store",
  });

  const text = await resp.text();
  console.log("[API] Django status:", resp.status);
  console.log("[API] Django raw body:", text);

  if (!resp.ok) {
    // just pass through status + body for debugging
    return new Response(text, {
      status: resp.status,
      headers: { "Content-Type": "application/json" },
    });
  }

  let parsed: any;
  try {
    parsed = JSON.parse(text);
  } catch (e) {
    console.error("[API] Failed to parse Django JSON:", e);
    // forward raw text so frontend can at least see something
    return new Response(text, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }

  // If Django returns DRF pagination { count, next, previous, results: [...] }
  let out: any = parsed;

  if (parsed && typeof parsed === "object" && Array.isArray(parsed.results)) {
    console.log(
      "[API] Detected paginated response, unwrapping .results. count:",
      parsed.count,
      "results length:",
      parsed.results.length,
    );
    out = parsed.results;
  } else if (Array.isArray(parsed)) {
    console.log("[API] Django already returned an array, forwarding as is. length:", parsed.length);
    out = parsed;
  } else {
    console.warn("[API] Unexpected Django payload shape, forwarding as is:", parsed);
  }

  return new Response(JSON.stringify(out), {
    status: 200,
    headers: { "Content-Type": "application/json" },
  });
}
