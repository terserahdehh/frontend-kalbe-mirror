import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET() {
  const cookieStore = await cookies();
  const sid = cookieStore.get("kscan_sessionid")?.value;
  const csrf = cookieStore.get("csrftoken")?.value;

  console.log("Fetching user from:", `${DJANGO_BASE}/dashboard/user`); 
  
  const resp = await fetch(`${DJANGO_BASE}/dashboard/user`, {
    headers: {
      "Accept": "application/json",
      "Cookie": `sessionid=${sid || ""}; csrftoken=${csrf || ""}`,
    },
    cache: "no-store",
    redirect: "manual",
  });

  const body = await resp.text();
  console.log("User API status:", resp.status, "body:", body); // Debug
  
  return new Response(body, {
    status: resp.status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}