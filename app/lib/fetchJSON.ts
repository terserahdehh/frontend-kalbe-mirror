/** ========= Base URL (lokal & deployment) =========
 *  1) Coba baca dari ENV (Vercel/Prod/Preview)
 *  2) Kalau dev & ENV belum ada -> default ke http://localhost:8000
 *  3) Kalau prod & ENV kosong -> same-origin (string kosong)
 */
const DJANGO_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_DJANGO_BASE) ||
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

function withBase(path: string) {
  if (!DJANGO_BASE) return path; // same-origin
  return path.startsWith("http") ? path : `${DJANGO_BASE}${path}`;
}

function getCookie(name: string) {
  if (typeof document === "undefined") return "";
  const match = document.cookie.match(new RegExp("(^|; )" + name + "=([^;]*)"));
  return match ? decodeURIComponent(match[2]) : "";
}

export async function fetchJSON<T>(path: string, opts?: RequestInit): Promise<T> {
  const res = await fetch(withBase(path), {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCookie("csrftoken") ?? "",
      ...(opts?.headers || {}),
    },
    ...opts,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (data && (data.detail || data.message)) || res.statusText;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return (data || {}) as T;
}
