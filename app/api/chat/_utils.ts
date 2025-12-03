// app/api/chat/_utils.ts
import { cookies } from "next/headers";

// Build headers for Django requests using the incoming Next.js cookies
export async function buildDjangoHeaders(extra?: Record<string, string>) {
  const cookieStore = await cookies();
  const kscan = cookieStore.get("kscan_sessionid")?.value ?? "";
  const csrf = cookieStore.get("csrftoken")?.value ?? "";

  return {
    Cookie: `sessionid=${kscan}; csrftoken=${csrf}`,
    ...extra,
  };
}

export const DJANGO_BASE = process.env.NEXT_PUBLIC_DJANGO_BASE!;
