"use client";

import { useEffect, useRef, useState, KeyboardEvent } from "react";
import styles from "./page.module.css";
import Konva from "konva";
import { Navbar } from "@/components/navbar_wave";
import { Footer } from "@/components/footer";

// ---------- Types ----------
type StructuredData = Record<string, any>;
type PdfJsLib = {
  getDocument: (src: any) => { promise: Promise<any> };
};

// ---------- Config ----------
const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL || ""; // e.g. http://127.0.0.1:8000
const OCR_ENDPOINT = "/api/ocr"
const SAVE_DB_ENDPOINT = "/api/save-to-db"


// REST endpoints for annotations/docs/comments
// ---------- REST endpoints for annotations/docs/comments ----------
const ANN_LIST = (docId: number | null, patId: number | null) =>
  // Proxy through Next.js route instead of Django
  docId && patId ? `/api/annotations?document=${docId}&patient=${patId}` : null;

const ANN_POST = `/api/annotations`;

// Single route handles DELETE via ?id= query
const ANN_ITEM = (id: number) => `/api/annotations?id=${id}`;

const DOC_ITEM = (docId: number | null) =>
  docId ? `${API_BASE}/api/v1/documents/${docId}/` : null;

const COMMENTS_LIST = (docId: number | null, patId: number | null) =>
  docId
    ? `${API_BASE}/api/v1/comments/?document=${docId}${
        patId ? `&patient=${patId}` : ""
      }`
    : null;

const COMMENTS_POST = `${API_BASE}/api/v1/comments/`;

const COMMENT_ITEM = (id: number) => `${API_BASE}/api/v1/comments/${id}/`;

const SAVE_ANNOTATED_PAGE = (docId: number | null, page: number) =>
  docId ? `${API_BASE}/api/v1/documents/${docId}/annotated-page/?page=${page}` : null;

const BUILD_ANNOTATED_PDF = (docId: number | null) =>
  docId ? `${API_BASE}/api/v1/documents/${docId}/build-annotated-pdf/` : null;




// CSV export endpoint (kept as-is; likely a Next.js API route)
const CSV_EXPORT_ENDPOINT = "/api/csv-export";

// ---------- Auth helpers ----------
const getCookie = (name: string) =>
  typeof document === "undefined"
    ? ""
    : document.cookie.split("; ").find(r => r.startsWith(name + "="))?.split("=")[1] || "";

/** Wrap fetch so cookies & CSRF are always handled */
async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}) {
  const method = (init.method || "GET").toUpperCase();
  const unsafe = method === "POST" || method === "PUT" || method === "PATCH" || method === "DELETE";
  const headers = new Headers(init.headers || {});
  if (unsafe) headers.set("X-CSRFToken", getCookie("csrftoken"));
  return fetch(input, { credentials: "include", ...init, headers });
}

// ---------- Helpers ----------
function coerceToStrings(data: StructuredData) {
  if (!data || typeof data !== "object") return data;
  const ensureObj = (o: unknown) => (o && typeof o === "object" ? (o as Record<string, any>) : {});
  const dem = ensureObj((data as any).DEMOGRAPHY);
  const vit = ensureObj((data as any).VITAL_SIGNS);
  const toStr = (v: any) => (v == null ? v : String(v));
  ["weight_kg", "height_cm", "bmi"].forEach((k) => {
    if (k in dem) dem[k] = toStr(dem[k]);
  });
  ["systolic_bp", "diastolic_bp", "heart_rate"].forEach((k) => {
    if (k in vit) vit[k] = toStr(vit[k]);
  });
  return { ...data, DEMOGRAPHY: dem, VITAL_SIGNS: vit };
}

const fmtJSON = (obj: unknown) => JSON.stringify(obj, null, 2);
const denorm = (nx: number, ny: number, w: number, h: number) => [nx * w, ny * h] as const;
const norm = (x: number, y: number, w: number, h: number) => [x / w, y / h] as const;

export default function Page() {
  // --- existing uploader UI state ---
  const inputRef = useRef<HTMLInputElement>(null);
  const dropRef = useRef<HTMLLabelElement>(null);
  const [visible, setVisible] = useState(false);
  const [meta, setMeta] = useState<string>("");
  const [prettyJson, setPrettyJson] = useState<string>("{}");
  const [lastFileName, setLastFileName] = useState<string>("");

  // --- work-area state (shown after OCR) ---
  const [showWorkArea, setShowWorkArea] = useState(false);

  // OCR results / ids
  const [docId, setDocId] = useState<number | null>(null);
  const [patientId, setPatientId] = useState<number | null>(null);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);
  const [originalJSON, setOriginalJSON] = useState<any>(null);
  const [jsonText, setJsonText] = useState<string>("");

  // PDF libs (lazy)
  const [pdfjs, setPdfjs] = useState<PdfJsLib | null>(null);
  const [KonvaNS, setKonvaNS] = useState<typeof import("konva") | null>(null);

  // PDF state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [curPage, setCurPage] = useState<number>(1);
  const [zoomPct, setZoomPct] = useState<number>(110);
  const [tool, setTool] = useState<"pan" | "pen" | "rect" | "eraser">("pan");
  
  // Konva handles
  const stageRef = useRef<Konva.Stage | null>(null);
  const layerRef = useRef<Konva.Layer | null>(null);
  const surfaceRef = useRef<Konva.Rect | null>(null);
  const selectedNodeRef = useRef<Konva.Node | null>(null);
  const penPointsRef = useRef<Array<{ x: number; y: number }>>([]);
  const isDrawingRef = useRef(false);
  const currentShapeRef = useRef<any>(null);

  // Keep draggable/listening state synced when tool changes
  useEffect(() => {
    if (stageRef.current) {
      stageRef.current.draggable(tool === "pan");
      stageRef.current.container().style.cursor =
        tool === "pan"
          ? "grab"
          : tool === "eraser"
          ? "not-allowed"
          : "crosshair";
    }
    if (surfaceRef.current) {
      // still listen in eraser mode
      surfaceRef.current.listening(tool !== "pan");
    }
  }, [tool]);

  // Comments state
  const [comments, setComments] = useState<any[]>([]);

  const [author, setAuthor] = useState("");
  const [commentText, setCommentText] = useState("");
  const [savingMsg, setSavingMsg] = useState("");

  // CSV exporting state
  const [exporting, setExporting] = useState(false);
  const [saving, setSaving] = useState(false)

  // Keyboard access for dropzone
  const onKeyDownDrop = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      inputRef.current?.click();
    }
  };

  const onChangeFile = async () => {
    const file = inputRef.current?.files?.[0];
    if (file) {
      setLastFileName(file.name);
      await handleUpload(file);
    }
  };

  // Lazy-load pdf.js + Konva AND do CSRF handshake
  useEffect(() => {
    let cancelled = false;
    (async () => {
      // CSRF handshake so csrftoken cookie exists for unsafe requests
      try { await fetch(`${API_BASE}/api/csrf/`, { credentials: "include" }); } catch {}

      const pdfModule: any = await import("pdfjs-dist");
      const workerUrl = new URL("pdfjs-dist/build/pdf.worker.mjs", import.meta.url).toString();
      pdfModule.GlobalWorkerOptions.workerSrc = workerUrl;
      if (!cancelled) setPdfjs(pdfModule as PdfJsLib);

      const konva = await import("konva");
      if (!cancelled) setKonvaNS(konva);
    })();
    return () => { cancelled = true; };
  }, []);

  async function saveShapeToServer(node: any) {
    const stage = stageRef.current;
    if (!stage || !docId || !patientId) return;

    const W = stage.width();
    const H = stage.height();

    let payload: any = null;

    if (node.className === "Line") {
      const pts: number[] = node.points();
      const pairs: Array<[number, number]> = [];
      for (let i = 0; i < pts.length; i += 2) {
        const [nx, ny] = norm(pts[i], pts[i + 1], W, H);
        pairs.push([nx, ny]);
      }
      if (pairs.length < 2) return; // ignore tiny strokes

      payload = {
        type: "pen",
        page: curPage,
        points: pairs,
        width: 2,
        color: "#ff5252",
      };
    } else if (node.className === "Rect") {
      const x1 = node.x();
      const y1 = node.y();
      const x2 = x1 + node.width();
      const y2 = y1 + node.height();
      const [nx1, ny1] = norm(x1, y1, W, H);
      const [nx2, ny2] = norm(x2, y2, W, H);

      // ignore zero-size rectangles
      if (Math.abs(nx2 - nx1) < 0.001 || Math.abs(ny2 - ny1) < 0.001) return;

      payload = {
        type: "rect",
        page: curPage,
        bbox: [nx1, ny1, nx2, ny2],
        width: 2,
        color: "#00c853",
      };
    } else {
      return;
    }

    try {
      const res = await apiFetch(ANN_POST, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          document: docId,
          patient: patientId,
          label: "",
          drawing_data: payload,
        }),
      });
      if (!res.ok) {
        console.error("Gagal menyimpan anotasi", await res.text());
        return;
      }
      const saved = await res.json();
      // Simpan id ke node supaya bisa dihapus kemudian
      node.setAttr("metaId", saved.id);
      node.setAttr("isAnno", true);
    } catch (err) {
      console.error("Error autosave anotasi:", err);
    }
  }

  // Helper: attach drawing handlers to a surface
  function attachSurfaceHandlers(
    surface: Konva.Rect,
    stage: Konva.Stage,
    layer: Konva.Layer
  ) {
    // Clean old handlers
    surface.off("mousedown touchstart mousemove touchmove mouseup touchend mouseleave");

    surface.on("mousedown touchstart", () => {
      // ❗ No drawing in pan/eraser mode
      if (!KonvaNS || tool === "pan" || tool === "eraser") return;

      const p = stage.getPointerPosition();
      if (!p) return;

      isDrawingRef.current = true;

      if (tool === "pen") {
        penPointsRef.current = [p];
        const line = new Konva.Line({
          points: [p.x, p.y],
          stroke: "#ff5252",
          strokeWidth: 2,
          lineCap: "round",
          lineJoin: "round",
          isAnno: true,
        });
        currentShapeRef.current = line as any;
        layer.add(line);
        layer.draw();
      } else if (tool === "rect") {
        const rect = new Konva.Rect({
          x: p.x,
          y: p.y,
          width: 0,
          height: 0,
          stroke: "#00c853",
          strokeWidth: 2,
          isAnno: true,
        });
        currentShapeRef.current = rect as any;
        layer.add(rect);
        layer.draw();
      }
    });

    surface.on("mousemove touchmove", () => {
      if (!isDrawingRef.current) return;
      const shape = currentShapeRef.current;
      if (!shape) return;

      const p = stage.getPointerPosition();
      if (!p) return;

      if ((shape as any).className === "Line") {
        penPointsRef.current.push(p);
        (shape as any).points(
          penPointsRef.current.flatMap((pt) => [pt.x, pt.y])
        );
      } else if ((shape as any).className === "Rect") {
        const sx = (shape as any).x();
        const sy = (shape as any).y();
        (shape as any).width(p.x - sx);
        (shape as any).height(p.y - sy);
      }
      layer.batchDraw();
    });

    // 🔥 On end → autosave
    const end = () => {
      if (!isDrawingRef.current) return;
      isDrawingRef.current = false;

      const shape = currentShapeRef.current as any;
      currentShapeRef.current = null;

      if (shape) {
        // fire-and-forget autosave
        void saveShapeToServer(shape);
      }
    };

    surface.on("mouseup touchend mouseleave", end);
  }



  useEffect(() => {
    const end = () => {
      isDrawingRef.current = false;
      currentShapeRef.current = null;
    };
    window.addEventListener("mouseup", end);
    window.addEventListener("touchend", end);
    window.addEventListener("mouseleave", end);
    return () => {
      window.removeEventListener("mouseup", end);
      window.removeEventListener("touchend", end);
      window.removeEventListener("mouseleave", end);
    };
  }, []);
  

  // Render a single PDF page
  async function renderPdfPage(url: string, pageNo: number) {
    if (!pdfjs) return;
    const loadingTask = pdfjs.getDocument(url);
    const pdf = await loadingTask.promise;
    if (totalPages === 0) setTotalPages(pdf.numPages);

    const page = await pdf.getPage(pageNo);
    const viewport = page.getViewport({ scale: zoomPct / 100 });
    const canvas = canvasRef.current!;
    const ctx = canvas.getContext("2d")!;
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    Object.assign(canvas.style, { position: "relative", zIndex: "1" });

    await page.render({ canvasContext: ctx as any, viewport }).promise;

    // Build/refresh Konva stage
    if (KonvaNS && stageHostRef.current) {
      Object.assign(stageHostRef.current.style, {
        position: "absolute",
        left: "0px",
        top: "0px",
        width: `${viewport.width}px`,
        height: `${viewport.height}px`,
        zIndex: "2",
        pointerEvents: "auto",
      });

      if (stageRef.current) {
        stageRef.current.destroy();
        stageRef.current = null;
      }
      const stage = new Konva.Stage({
        container: stageHostRef.current,
        width: viewport.width,
        height: viewport.height,
        draggable: tool === "pan",
      });
      stage.container().style.cursor = tool === "pan" ? "grab" : "crosshair";
      stageRef.current = stage;

      const layer = new Konva.Layer();
      stage.add(layer);
      layerRef.current = layer;

      // Transparent surface to guarantee pointer capture
      const surface = new Konva.Rect({
        x: 0,
        y: 0,
        width: viewport.width,
        height: viewport.height,
        fill: "rgba(0,0,0,0)",
        listening: tool !== "pan",
      });
      layer.add(surface);
      surfaceRef.current = surface;

      // selection (click existing shapes)
      stage.on("click tap", async (e: any) => {
        const layer = layerRef.current;
        if (!layer) return;

        // Clicked background?
        if (e.target === stage || e.target === surface) {
          if (tool !== "eraser" && selectedNodeRef.current) {
            (selectedNodeRef.current as any).strokeEnabled(false);
            layer.draw();
            selectedNodeRef.current = null;
          }
          return;
        }

        // Get annotation node (sometimes you click a child)
        const raw = e.target.getParent()?.attrs?.isAnno
          ? e.target.getParent()
          : e.target;
        const node: any = raw && raw.attrs?.isAnno ? raw : null;
        if (!node) return;

        // 🧽 Eraser mode → delete immediately (no confirm dialog)
        if (tool === "eraser") {
          const id = node.attrs?.metaId;
          try {
            if (id) {
              const res = await apiFetch(ANN_ITEM(id), { method: "DELETE" });
              if (!res.ok && res.status !== 204) {
                console.error("Gagal menghapus anotasi:", await res.text());
              }
            }
          } catch (err) {
            console.error("Error delete anotasi:", err);
          }

          node.destroy();
          layer.draw();
          if (selectedNodeRef.current === node) {
            selectedNodeRef.current = null;
          }
          return;
        }

        // ✏️ Normal mode → just select
        if (selectedNodeRef.current) {
          (selectedNodeRef.current as any).strokeEnabled(false);
        }
        selectedNodeRef.current = node;
        node.stroke("dodgerblue");
        node.strokeEnabled(true);
        layer.draw();
      });


      // 🔧 attach drawing handlers here
      attachSurfaceHandlers(surface, stage, layer);

      await loadAnnotationsForPage(pageNo);
    }
  }

  // Re-render when deps change
  useEffect(() => {
    if (!pdfUrl) return;
    renderPdfPage(pdfUrl, curPage);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pdfjs, KonvaNS, pdfUrl, curPage, zoomPct, tool]);

  // Load annotations for current page
  async function loadAnnotationsForPage(pageOverride?: number) {
    const url = ANN_LIST(docId, patientId);
    if (!url || !stageRef.current || !KonvaNS) return;

    // Fetch all annotations for this document/patient
    const res = await apiFetch(url);
    let data: any = {};
    try {
      data = await res.json();
    } catch {
      data = {};
    }

    const items: any[] = Array.isArray(data?.results)
      ? data.results
      : Array.isArray(data)
      ? data
      : [];

    // Reset layer (but keep stage)
    if (layerRef.current) {
      layerRef.current.destroy();
    }

    const stage = stageRef.current!;
    const newLayer = new Konva.Layer();
    stage.add(newLayer);
    layerRef.current = newLayer;

    const w = stage.width();
    const h = stage.height();

    // Create transparent interactive surface again
    const surface = new Konva.Rect({
      x: 0,
      y: 0,
      width: w,
      height: h,
      fill: "rgba(0,0,0,0)",
      listening: tool !== "pan",
    });
    newLayer.add(surface);
    surfaceRef.current = surface;

    // Attach drawing handlers again
    attachSurfaceHandlers(surface, stage, newLayer);

    // Determine which page's annotations to load
    const activePage = pageOverride ?? curPage;

    // Render annotations
    items.forEach((a: any) => {
      const d = a?.drawing_data || {};
      if ((d.page || 1) !== activePage) return;

      if (d.type === "rect" && d.bbox) {
        const [x1n, y1n, x2n, y2n] = d.bbox as [number, number, number, number];
        const [x1, y1] = denorm(x1n, y1n, w, h);
        const [x2, y2] = denorm(x2n, y2n, w, h);

        const rect = new Konva.Rect({
          x: x1,
          y: y1,
          width: x2 - x1,
          height: y2 - y1,
          stroke: d.color || "#00c853",
          strokeWidth: d.width || 2,
          isAnno: true,
          metaId: a.id,
        });

        newLayer.add(rect);

      } else if (d.type === "pen" && d.points) {
        const pts = (d.points as [number, number][])
          .flatMap(([nx, ny]) => denorm(nx, ny, w, h)) as unknown as number[];

        const line = new Konva.Line({
          points: pts,
          stroke: d.color || "#ff5252",
          strokeWidth: d.width || 2,
          lineCap: "round",
          lineJoin: "round",
          isAnno: true,
          metaId: a.id,
        });

        newLayer.add(line);
      }
    });

    newLayer.draw();
  }


  async function exportAnnotatedPageBlob(): Promise<Blob | null> {
    const pdfCanvas = canvasRef.current;
    const stage = stageRef.current;
    if (!pdfCanvas || !stage) {
      alert("PDF atau anotasi belum siap.");
      return null;
    }

    const w = pdfCanvas.width;
    const h = pdfCanvas.height;

    // Offscreen canvas to merge PDF + annotations
    const tmp = document.createElement("canvas");
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext("2d");
    if (!ctx) return null;

    // 1) Draw PDF page
    ctx.drawImage(pdfCanvas, 0, 0);

    // 2) Draw Konva stage (annotations) onto same canvas
    const annoDataUrl = stage.toDataURL({ pixelRatio: 1 });
    await new Promise<void>((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        ctx.drawImage(img, 0, 0, w, h);
        resolve();
      };
      img.onerror = (e) => reject(e);
      img.src = annoDataUrl;
    });

    // 3) Export as PNG blob
    return await new Promise<Blob | null>((resolve) =>
      tmp.toBlob((b) => resolve(b), "image/png")
    );
  }

  async function saveAnnotatedPage() {
    if (!docId) {
      alert("Tidak ada dokumen yang aktif.");
      return;
    }
    const blob = await exportAnnotatedPageBlob();
    if (!blob) return;

    const url = SAVE_ANNOTATED_PAGE(docId, curPage);
    if (!url) return;

    const form = new FormData();
    form.append("image", blob, `annotated_page_${curPage}.png`);

    try {
      const res = await apiFetch(url, {
        method: "POST",
        body: form,
      });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Gagal menyimpan halaman anotasi");
      }
      const data = await res.json();
      alert("Berhasil disimpan ke Supabase:\n" + data.url);
    } catch (err: any) {
      console.error(err);
      alert("Terjadi kesalahan saat menyimpan: " + err.message);
    }
  }


  async function saveLastShape() {
    const stage = stageRef.current;
    const layer = layerRef.current;
    if (!stage || !layer || layer.children.length <= 1) {
      // children[0] is the surface; need at least 2 nodes to have a drawn shape
      alert("Gambar sesuatu terlebih dahulu.");
      return;
    }
    const n = layer.children[layer.children.length - 1] as any;
    if (n === surfaceRef.current) {
      alert("Gambar sesuatu terlebih dahulu.");
      return;
    }

    const W = stage.width();
    const H = stage.height();

    let payload: any = null;
    if (n.className === "Line") {
      const pts = n.points() as number[];
      const pairs: Array<[number, number]> = [];
      for (let i = 0; i < pts.length; i += 2) {
        pairs.push([...norm(pts[i], pts[i + 1], W, H)] as [number, number]);
      }
      payload = { 
        type: "pen", 
        page: curPage, 
        points: pairs, 
        width: 2, 
        color: "#ff5252" 
      };
    } else if (n.className === "Rect") {
      const x1 = n.x(), y1 = n.y(), x2 = x1 + n.width(), y2 = y1 + n.height();
      const [nx1, ny1] = norm(x1, y1, W, H);
      const [nx2, ny2] = norm(x2, y2, W, H);
      payload = { type: "rect", page: curPage, bbox: [nx1, ny1, nx2, ny2], width: 2, color: "#00c853" };
    } else {
      alert("Bentuk tidak didukung.");
      return;
    }

    const res = await apiFetch(ANN_POST, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document: docId, patient: patientId, label: "", drawing_data: payload }),
    });
    if (!res.ok) {
      alert("Gagal menyimpan anotasi.");
      return;
    }
    await loadAnnotationsForPage();
  }

  async function renderPageWithAnnotationsToBlob(
    pageNo: number,
    annotations: any[]
  ): Promise<Blob> {
    if (!pdfjs || !pdfUrl) {
      throw new Error("PDF belum siap.");
    }

    // Load document once per call of this helper
    const loadingTask = pdfjs.getDocument(pdfUrl);
    const pdf = await loadingTask.promise;

    const page = await pdf.getPage(pageNo);
    const viewport = page.getViewport({ scale: zoomPct / 100 });

    // Offscreen canvas just for this page
    const canvas = document.createElement("canvas");
    canvas.width = viewport.width;
    canvas.height = viewport.height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Tidak bisa membuat canvas context.");

    // 1) Render PDF page into this offscreen canvas
    await page.render({ canvasContext: ctx as any, viewport }).promise;

    // 2) Draw annotations for this page
    const pageAnnos = annotations.filter((a: any) => {
      const d = a?.drawing_data || {};
      return (d.page || 1) === pageNo;
    });

    for (const a of pageAnnos) {
      const d = a.drawing_data || {};
      ctx.save();

      if (d.type === "rect" && d.bbox) {
        const [x1n, y1n, x2n, y2n] = d.bbox as [number, number, number, number];
        const [x1, y1] = denorm(x1n, y1n, canvas.width, canvas.height);
        const [x2, y2] = denorm(x2n, y2n, canvas.width, canvas.height);

        ctx.strokeStyle = d.color || "#00c853";
        ctx.lineWidth = d.width || 2;
        ctx.strokeRect(x1, y1, x2 - x1, y2 - y1);
      } else if (d.type === "pen" && d.points) {
        const pts = d.points as [number, number][];
        if (pts.length >= 2) {
          ctx.strokeStyle = d.color || "#ff5252";
          ctx.lineWidth = d.width || 2;

          const [x0, y0] = denorm(pts[0][0], pts[0][1], canvas.width, canvas.height);
          ctx.beginPath();
          ctx.moveTo(x0, y0);
          for (let i = 1; i < pts.length; i++) {
            const [x, y] = denorm(pts[i][0], pts[i][1], canvas.width, canvas.height);
            ctx.lineTo(x, y);
          }
          ctx.stroke();
        }
      }

      ctx.restore();
    }

    // 3) Convert to PNG blob
    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((b) => {
        if (!b) return reject(new Error("toBlob() gagal"));
        resolve(b);
      }, "image/png");
    });

    return blob;
  }

  async function buildAnnotatedPdf() {
    if (!docId) {
      alert("Tidak ada dokumen yang aktif.");
      return;
    }
    if (!pdfUrl || !pdfjs) {
      alert("PDF belum siap.");
      return;
    }

    const ok = confirm("Buat PDF akhir dari SEMUA halaman yang sudah dianotasi?");
    if (!ok) return;

    try {
      // 1) Ambil semua anotasi sekali saja
      const annUrl = ANN_LIST(docId, patientId);
      if (!annUrl) throw new Error("URL anotasi belum siap.");

      const annRes = await apiFetch(annUrl);
      let annData: any = {};
      try {
        annData = await annRes.json();
      } catch {
        annData = {};
      }

      const annotations: any[] = Array.isArray(annData?.results)
        ? annData.results
        : Array.isArray(annData)
        ? annData
        : [];

      // 2) Load PDF & hitung jumlah halaman
      const loadingTask = pdfjs.getDocument(pdfUrl);
      const pdf = await loadingTask.promise;
      const pageCount = pdf.numPages;

      // 3) Untuk tiap halaman: render + anotasi -> PNG -> POST ke /annotated-page/
      for (let pageNo = 1; pageNo <= pageCount; pageNo++) {
        const blob = await renderPageWithAnnotationsToBlob(pageNo, annotations);

        const saveUrl = SAVE_ANNOTATED_PAGE(docId, pageNo);
        if (!saveUrl) continue;

        const form = new FormData();
        form.append("image", blob, `annotated_page_${pageNo}.png`);

        const res = await apiFetch(saveUrl, {
          method: "POST",
          body: form,
        });

        if (!res.ok && res.status !== 201) {
          const txt = await res.text();
          throw new Error(`Gagal menyimpan halaman ${pageNo}: ${txt}`);
        }
      }

      // 4) Setelah semua halaman tersimpan, minta backend gabung ke satu PDF
      const buildUrl = BUILD_ANNOTATED_PDF(docId);
      const res = await apiFetch(buildUrl, { method: "POST" });

      if (!res.ok) {
        const txt = await res.text();
        throw new Error(txt || "Gagal membuat PDF annotated");
      }

      const data = await res.json();
      const finalUrl = data.annotated_pdf_url as string | undefined;

      if (finalUrl) {
        alert("PDF annotated berhasil dibuat.\nURL: " + finalUrl);
        // if you want:
        // window.open(finalUrl, "_blank");
      } else {
        alert("PDF berhasil dibuat, tapi URL tidak ditemukan di respons.");
      }
    } catch (err: any) {
      console.error(err);
      alert(
        "Terjadi kesalahan saat membuat PDF annotated: " + (err?.message || String(err))
      );
    }
  }

  async function deleteSelected() {
    const node = selectedNodeRef.current as any;
    if (!node) return alert("Pilih anotasi dulu (klik).");
    const id = node?.attrs?.metaId;
    if (!id) return alert("Hanya anotasi yang sudah disimpan yang bisa dihapus.");
    if (!confirm("Hapus anotasi ini?")) return;
    const res = await apiFetch(ANN_ITEM(id), { method: "DELETE" });
    if (res.status !== 204) return alert("Gagal menghapus anotasi.");
    await loadAnnotationsForPage();
  }

  // ---------- Comments ----------
  async function loadComments() {
    const url = COMMENTS_LIST(docId, patientId);
    if (!url) return;

    const res = await apiFetch(url);
    let data: any = {};
    try { data = await res.json(); } catch {}

    const items = Array.isArray(data?.results)
      ? data.results
      : Array.isArray(data)
      ? data
      : [];

    setComments(items);
  }

  useEffect(() => {
    if (docId) void loadComments();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [docId]);

  async function addComment() {
    if (!docId) return alert("Jalankan OCR terlebih dahulu.");
    const body = commentText.trim();
    if (!body) return;
    const res = await apiFetch(COMMENTS_POST, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ document: docId, patient: patientId, author, body }),
    });
    if (res.ok) {
      setCommentText("");
      loadComments();
    } else {
      alert("Gagal menambahkan komentar: " + (await res.text()));
    }
  }

  async function deleteComment(id: number) {
    const r = await apiFetch(COMMENT_ITEM(id), { method: "DELETE" });
    if (r.status === 204) loadComments();
  }

  // ---------- OCR upload ----------
  async function handleUpload(file: File) {
    setVisible(true);
    setMeta("Memproses…");
    setPrettyJson("");

    const form = new FormData();
    form.append("pdf", file);

    try {
      const res = await apiFetch(OCR_ENDPOINT, { method: "POST", body: form });
      if (!res.ok) throw new Error("Gagal memproses dokumen");
      const data = await res.json();

      const coerced = coerceToStrings(data.structured_data ?? {});
      const pretty = JSON.stringify(coerced, null, 2);
      setPrettyJson(pretty);

      setOriginalJSON(data.structured_data || {});
      setJsonText(fmtJSON(data.structured_data || {}));

      setDocId(data.document_id);
      setPatientId(data.patient_id);
      setPdfUrl(data.pdf_url);

      const t = data.processing_time != null ? `${data.processing_time}s` : "—";
      const errSpan = data.error ? ` • <span style="color:#b42318">Error: ${String(data.error)}</span>` : "";
      setMeta(`Berkas: <strong>${file.name}</strong> • Waktu proses: <strong>${t}</strong>${errSpan}`);

      try {
        const r = await fetch(data.pdf_url, { method: "GET" });
        if (!r.ok) throw new Error(`PDF tidak dapat diakses (${r.status}) ${data.pdf_url}`);
      } catch (err: any) {
        console.error("PDF prefetch error:", err);
        alert("Tidak bisa mengakses PDF di: " + data.pdf_url + "\nPeriksa MEDIA_URL/path.");
        return;
      }

      setShowWorkArea(true);
      await loadComments();
    } catch (err: any) {
      setMeta(err?.message ?? "Terjadi kesalahan");
      setPrettyJson("{}");
    }
  }

  // ---------- Save JSON back to Document ----------
  async function saveJSONToDoc() {
    const url = DOC_ITEM(docId);
    if (!url) return;
    try {
      const obj = JSON.parse(jsonText);
      setSavingMsg("Menyimpan…");
      const res = await apiFetch(url, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payload_json: obj }),
      });
      if (!res.ok) throw new Error(await res.text());
      setSavingMsg("Tersimpan ✓");
      setTimeout(() => setSavingMsg(""), 1500);
    } catch (e: any) {
      setSavingMsg("Error: " + e.message);
    }
  }

  // ---------- CSV Export ----------
  const onExportCSV = async () => {
    try {
      setExporting(true);
      const jsonTextLocal = prettyJson && prettyJson.trim();
      if (!jsonTextLocal || jsonTextLocal === "{}") {
        setMeta("Tidak ada data untuk diekspor");
        return;
      }
      let payload: any;
      try {
        payload = JSON.parse(jsonTextLocal);
      } catch {
        setMeta("Format JSON tidak valid untuk ekspor");
        return;
      }

      const res = await fetch(CSV_EXPORT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/csv" },
        body: JSON.stringify({
          data: payload,
          filename: lastFileName
        }),
      });

      if (!res.ok) {
        const text = await res.text();
        throw new Error(text || "Gagal mengekspor CSV");
      }

      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="?([^";]+)"?/i);
      const filename = match?.[1] || `${(lastFileName || "hasil").replace(/\.[^.]+$/, "")}.csv`;

      const url = URL.createObjectURL(blob);
      const a = Object.assign(document.createElement("a"), { href: url, download: filename });
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setMeta(err?.message ?? "Terjadi kesalahan saat ekspor CSV");
    } finally {
      setExporting(false);
    }

  };
  const onSaveToDatabase = async () => {
    try {
      setSaving(true)
      const jsonText = prettyJson && prettyJson.trim()
      if (!jsonText || jsonText === "{}") {
        setMeta(prev => prev.replace(/<span style="color:#b42318">.*?<\/span>/, "").replace(/<span style="color:#16a34a">.*?<\/span>/, "") + 
          ` • <span style="color:#f59e0b">Tidak ada data untuk disimpan</span>`)
        return
      }
      let payload: any
      try {
        payload = JSON.parse(jsonText)
      } catch {
        setMeta(prev => prev.replace(/<span style="color:#b42318">.*?<\/span>/, "").replace(/<span style="color:#16a34a">.*?<\/span>/, "") + 
          ` • <span style="color:#b42318">Format JSON tidak valid untuk disimpan</span>`)
        return
      }

      const datasetName = (lastFileName || "hasil").replace(/\.[^.]+$/, "")
      const res = await fetch(SAVE_DB_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: datasetName,
          source_json: payload,
        }),
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        const errorMsg = errorData.details || errorData.error || "Gagal menyimpan ke database"
        console.error("Save to database failed:", res.status, errorData)
        throw new Error(`[${res.status}] ${errorMsg}`)
      }

      const result = await res.json()
      console.log("Save to database response:", result)

      let statusMsg = `<span style="color:#16a34a">✓ Berhasil disimpan ke database (ID: ${result.id})`
      
      if (result.patient_id) {
        statusMsg += ` & Patient (ID: ${result.patient_id})`
      }
      
      if (result.patient_error) {
        statusMsg += `</span> • <span style="color:#f59e0b">⚠ ${result.patient_error}`
      }
      
      statusMsg += `</span>`

      setMeta(prev => prev.replace(/<span style="color:#b42318">.*?<\/span>/, "").replace(/<span style="color:#16a34a">.*?<\/span>/, "") + ` • ${statusMsg}`)

    } catch (err: any) {
      const errorMsg = err?.message || "Terjadi kesalahan saat menyimpan ke database"
      console.error("onSaveToDatabase error:", err)
      setMeta(prev => prev.replace(/<span style="color:#b42318">.*?<\/span>/, "").replace(/<span style="color:#16a34a">.*?<\/span>/, "") + 
        ` • <span style="color:#b42318">✗ Error: ${errorMsg}</span>`)
    } finally {
      setSaving(false)
    }
  }

  // Top (existing) UI
  const onDownload = () => {
    const blob = new Blob([prettyJson], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: (lastFileName || "hasil").replace(/\.[^.]+$/, "") + ".json",
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const onClear = () => {
    // Reset file input so it doesn't keep the previous file
    if (inputRef.current) {
      inputRef.current.value = "";
    }

    // Hard refresh the current page (clears all React state, Konva, etc.)
    window.location.reload();
  };


  // ---------- Render ----------
  return (
    <>
      {/* NAVBAR (unchanged) */}
      <header>
        <Navbar />
      </header>
      <div style={{ color: '#e7f3eb' }}>Semua / Trial Docs</div>


      {/* CONTENT (unchanged uploader) */}
      <main>
        <section className={styles.content}>
          <a className={styles.infoBtn} href="#" aria-label="Info">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"
                 stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"
                 strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <circle cx="12" cy="8" r="1"></circle>
            </svg>
          </a>

          <label
            className={styles.drop}
            htmlFor="pdfInput"
            id="dropZone"
            tabIndex={0}
            ref={dropRef}
            onKeyDown={onKeyDownDrop}
          >
            <div className={styles.plus} aria-hidden="true">
              <svg width="30" height="30" viewBox="0 0 24 24" fill="none"
                   stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"
                   strokeLinejoin="round">
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </div>
            <small className={styles.dropCaption}>Mengunggah<br />berkas baru</small>
            <input
              id="pdfInput"
              className={styles.fileInput}
              ref={inputRef}
              type="file"
              name="pdf"
              accept="application/pdf"
              onChange={onChangeFile}
            />
          </label>
        </section>

        {/* Result (pretty JSON panel) */}
        {visible && (
          <section id="resultPanel" className={styles.panel} aria-live="polite">
            <h3>Hasil Ekstraksi</h3>
            <pre id="jsonOut">{prettyJson}</pre>
            <div className={styles.actions}>
              <button className={styles.btn} id="downloadBtn" type="button" onClick={onDownload}>
                Unduh JSON
              </button>
              <button
                className={styles.btn}
                type="button"
                onClick={onExportCSV}
                disabled={exporting}
                aria-label="Ekspor CSV"
              >
                {exporting ? "Mengekspor…" : "Ekspor CSV"}
              </button>
                <button
                className={styles.btn}
                type="button"
                onClick={onSaveToDatabase}
                disabled={saving}
                aria-label="Simpan ke Database"
              >
                {saving ? "Menyimpan…" : "Simpan ke Database"}
              </button>
              <button className={`${styles.btn} ${styles.btnSecondary}`} type="button" id="clearBtn" onClick={onClear}>
                Bersihkan
              </button>
            </div>
            <div
              className={styles.meta}
              id="meta"
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: meta }}
            />
          </section>
        )}

        {/* --- WORK AREA: appears only AFTER OCR completes --- */}
        {showWorkArea && (
          <section className={styles.panel} style={{ marginTop: 16 }}>
            <h3>Annotate PDF • Edit JSON • Comments</h3>

            {/* Toolbar */}
            <div style={{
              display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center",
              border: "1px solid #e5e7eb", padding: 8, borderRadius: 10, background: "#fff", marginBottom: 8
            }}>
              {(["pan", "pen", "rect", "eraser"] as const).map((t) => (
                <button
                  key={t}
                  className={styles.btn}
                  onClick={() => setTool(t)}
                  aria-pressed={tool === t}
                >
                  {t === "pan"
                    ? "Pan"
                    : t === "pen"
                    ? "Pen"
                    : t === "rect"
                    ? "Kotak"
                    : "Hapus"}
                </button>
              ))}

              {/* Zoom Control */}
              <label className={styles.badge} style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                Zoom
                <input
                  type="range"
                  min={60}
                  max={200}
                  value={zoomPct}
                  onChange={(e) => setZoomPct(parseInt(e.target.value, 10))}
                />
              </label>

              {/* Page Navigation */}
              <div className={styles.badge} style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
                <button className={styles.btn} onClick={() => setCurPage((p) => Math.max(1, p - 1))}>‹</button>
                <span className={styles.muted}>Page {totalPages ? curPage : "?"} of {totalPages || "?"}</span>
                <button className={styles.btn} onClick={() => setCurPage((p) => (totalPages ? Math.min(totalPages, p + 1) : p))}>›</button>
              </div>

              {/* NEW: Save annotated PDF page to Supabase */}
              <button className={styles.btn} onClick={saveAnnotatedPage}>Simpan Halaman Ini</button>
              <button className={styles.btn} onClick={buildAnnotatedPdf}>Simpan PDF Akhir</button>
              {/* Reload annotations */}
              <button className={styles.btn} onClick={loadAnnotationsForPage}>Muat Ulang</button>

            </div>

            {/* 2-column layout */}
            <div style={{ display: "grid", gridTemplateColumns: "1.2fr 0.8fr", gap: 12 }}>
              {/* Left: PDF + overlay */}
              <div style={{ background: "#fafafa", border: "1px solid #e5e7eb", borderRadius: 10, overflow: "hidden" }}>
                <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-start", overflow: "auto", height: "85vh", padding: 10 }}>
                  <div style={{ position: "relative" }}>
                    <canvas
                      ref={canvasRef}
                      style={{ display: "block", background: "#fff", boxShadow: "0 2px 10px rgba(0,0,0,.08)", position: "relative", zIndex: 1 }}
                    />
                    <div
                      ref={stageHostRef}
                      style={{ position: "absolute", left: 0, top: 0, zIndex: 2, pointerEvents: "auto" }}
                    />
                  </div>
                </div>
              </div>

              {/* Right: JSON editor + comments */}
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {/* JSON editor card */}
                <div className={styles.card}>
                  <header className={styles.cardHeader}><strong>OCR JSON (editable)</strong></header>
                  <div className={styles.cardBody}>
                    <textarea
                      style={{ width: "100%", minHeight: 220, fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace", fontSize: 13 }}
                      value={jsonText}
                      onChange={(e) => setJsonText(e.target.value)}
                      placeholder="OCR structured JSON here…"
                    />
                    <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
                      <button className={styles.btn} onClick={() => {
                        try { setJsonText(fmtJSON(JSON.parse(jsonText))); }
                        catch (e: any) { alert("JSON tidak valid: " + e.message); }
                      }}>Format</button>
                      <button className={styles.btn} onClick={saveJSONToDoc}>Simpan ke Document</button>
                      <span className={styles.muted}>{savingMsg}</span>
                    </div>
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      <button className={styles.btn} onClick={() => {
                        if (!originalJSON) return alert("Belum ada JSON asli.");
                        const blob = new Blob([fmtJSON(originalJSON)], { type: "application/json" });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url; a.download = "ocr_original.json";
                        document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
                      }}>Unduh JSON Asli</button>
                      <button className={styles.btn} onClick={() => {
                        try {
                          const edited = JSON.parse(jsonText);
                          const blob = new Blob([fmtJSON(edited)], { type: "application/json" });
                          const url = URL.createObjectURL(blob);
                          const a = document.createElement("a");
                          a.href = url; a.download = "ocr_edited.json";
                          document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
                        } catch (e: any) { alert("JSON tidak valid: " + e.message); }
                      }}>Unduh JSON Edit</button>
                    </div>
                  </div>
                </div>

                {/* Comments card */}
                <div className={styles.card}>
                  <header className={styles.cardHeader}><strong>Komentar</strong></header>
                  <div className={styles.cardBody}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <input
                        className={styles.badge}
                        placeholder="Nama Anda"
                        value={author}
                        onChange={(e) => setAuthor(e.target.value)}
                      />
                      <input
                        className={styles.input}
                        placeholder="Tulis komentar…"
                        value={commentText}
                        onChange={(e) => setCommentText(e.target.value)}
                        style={{ flex: 1 }}
                      />
                      <button className={styles.btn} onClick={addComment}>Tambah</button>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 10 }}>
                      {(Array.isArray(comments) ? comments : []).map((c) => (
                        <div key={c.id} className={styles.comment}>
                          <div className={styles.muted}>
                            {c.author || "Anonymous"} • {new Date(c.created_at).toLocaleString()}
                          </div>
                          <div
                            style={{ marginTop: 4 }}
                            // eslint-disable-next-line react/no-danger
                            dangerouslySetInnerHTML={{
                              __html: String(c.body || "").replace(
                                /[<>&]/g,
                                (s) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" }[s] as string),
                              ),
                            }}
                          />
                          <div style={{ marginTop: 6 }}>
                            <button className={styles.btn} onClick={() => deleteComment(c.id)}>Hapus</button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}
      </main>
      <Footer ></Footer>
    </>
  );
}
