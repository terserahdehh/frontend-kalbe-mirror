import { cookies } from "next/headers";

const DJANGO_BASE = process.env.DJANGO_BASE_URL!;

export async function GET(req: Request, { params }: { params: any }) {
  try {
    const resolvedParams = await params;
    const { id } = resolvedParams;
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "view";

    if (!id) {
      return new Response("Missing file id", { status: 400 });
    }

    // Get session cookie from Next.js
    const cookieStore = await cookies();
    const sid = cookieStore.get("kscan_sessionid")?.value;

    // 1️⃣ Fetch file metadata from Django API
    const metadataResp = await fetch(`${DJANGO_BASE}/dataset/files/${id}/`, {
      headers: {
        "Accept": "application/json",
        "Cookie": sid ? `sessionid=${sid}` : "",
      },
      cache: "no-store",
      redirect: "manual",
    });

    if (!metadataResp.ok) {
      const text = await metadataResp.text();
      return new Response(`Failed to fetch file metadata: ${text}`, { status: metadataResp.status });
    }

    const fileData = await metadataResp.json();

    if (!fileData || !fileData.uploaded_url) {
      return new Response("File not found or missing uploaded_url", { status: 404 });
    }

    // 2️⃣ Fetch the actual file from uploaded_url
    const fileResp = await fetch(fileData.uploaded_url, {
      headers: {
        "Cookie": sid ? `sessionid=${sid}` : "",
      },
      cache: "no-store",
    });

    if (!fileResp.ok) {
      const text = await fileResp.text().catch(() => "");
      return new Response(text || `Upstream fetch failed with status ${fileResp.status}`, { status: fileResp.status });
    }

    const contentType = fileResp.headers.get("content-type") || "application/octet-stream";
    const cacheControl = fileResp.headers.get("cache-control");
    const dispositionType = action === "download" ? "attachment" : "inline";
    const filenameSafe = (fileData.filename || "download").replace(/["\\]/g, "");

    function rfc5987Encode(str: string) {
      return encodeURIComponent(str)
        .replace(/'/g, '%27')
        .replace(/\(/g, '%28')
        .replace(/\)/g, '%29')
        .replace(/\*/g, '%2A');
    }

    const headers = new Headers({
      "Content-Type": contentType,
      "Content-Disposition": `${dispositionType}; filename="${filenameSafe}"; filename*=UTF-8''${rfc5987Encode(filenameSafe)}`,
    });
    if (cacheControl) headers.set("Cache-Control", cacheControl);

    const arrayBuffer = await fileResp.arrayBuffer();
    return new Response(arrayBuffer, { status: 200, headers });
  } catch (err: any) {
    console.error("File proxy error:", err);
    return new Response(String(err?.message || "Unknown error"), { status: 500 });
  }
}
