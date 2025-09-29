"use client";

import { useEffect, useRef, useState } from "react";
import * as fabric from "fabric";
import { saveAnnotation, updateAnnotation, getAnnotation } from "@/app/api/annotate/route";


type Tool = "pan" | "draw" | "text" | "erase";

type Props = {
    documentId: string | number;
    patientId: string | number;
    initialAnnotationId?: string | number; // optional: to load existing
};

export default function PdfAnnotator({ documentId, patientId, initialAnnotationId }: Props) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);
    const pdfCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const [fabricCanvas, setFabricCanvas] = useState<fabric.Canvas | null>(null);
    const pdfjsRef = useRef<any>(null);

    const [pdfDoc, setPdfDoc] = useState<any>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [pageCount, setPageCount] = useState(0);
    const [scale, setScale] = useState(1.2);

    const [tool, setTool] = useState<Tool>("draw");
    const [isErasing, setIsErasing] = useState(false);

    const [status, setStatus] = useState<string>("Upload a PDF to start…");

    // load existing annotation (optional)
    useEffect(() => {
        (async () => {
            if (!initialAnnotationId) return;
            try {
                const data = await getAnnotation(documentId, patientId, initialAnnotationId);
                // we’ll load this JSON into fabric after canvas is ready; keep it on window for simplicity
                (window as any).__PRELOAD_FABRIC_JSON__ = data?.drawing;
            } catch (e) {
                console.warn(e);
            }
        })();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialAnnotationId]);

    // init fabric canvas
    useEffect(() => {
        const fc = new fabric.Canvas("anno-overlay", {
            selection: true,
            preserveObjectStacking: true,
        });
        setFabricCanvas(fc);

        return () => {
            fc.dispose();
        };
    }, []);

    // inside PdfAnnotator
    useEffect(() => {
        let mounted = true;

        (async () => {
            try {
                // Use the browser/ESM build that actually exposes getDocument in Next
                const pdfjs = await import("pdfjs-dist/build/pdf"); // <= no .mjs

                // Point to the worker you copied to /public
                (pdfjs as any).GlobalWorkerOptions.workerSrc =
                    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";

                if (mounted) {
                    pdfjsRef.current = pdfjs;
                    setStatus("Ready. Upload a PDF to start…");
                    console.log("pdfjs loaded?", !!(pdfjs as any).getDocument);
                }
            } catch (err) {
                console.error("Failed to init pdf.js", err);
                setStatus("Failed to initialize PDF engine.");
            }
        })();

        return () => { mounted = false; };
    }, []);


    async function openPdf(file: File) {
        try {
            // wait up to ~1s for the loader effect
            for (let i = 0; i < 20 && !pdfjsRef.current; i++) {
                await new Promise(r => setTimeout(r, 50));
            }
            const pdfjs = pdfjsRef.current;
            if (!pdfjs) { setStatus("PDF engine not ready (init failed)."); return; }

            setStatus("Loading PDF…");
            const buf = await file.arrayBuffer();
            const doc = await (pdfjs as any).getDocument({ data: buf }).promise;
            setPdfDoc(doc);
            setPageCount(doc.numPages);
            setPageNumber(1);
            setStatus(`PDF loaded (${doc.numPages} pages).`);
        } catch (err: any) {
            console.error(err);
            setStatus(`Failed to open PDF: ${err?.message || String(err)}`);
        }
    }

    async function renderPage(pageNo: number) {
        if (!pdfDoc || !pdfCanvasRef.current || !fabricCanvas) return;

        const page = await pdfDoc.getPage(pageNo);
        const viewport = page.getViewport({ scale });
        const canvas = pdfCanvasRef.current;
        const ctx = canvas.getContext("2d")!;
        canvas.width = viewport.width;
        canvas.height = viewport.height;

        // match overlay size to pdf canvas
        const overlay = fabricCanvas.getElement() as HTMLCanvasElement;
        overlay.width = canvas.width;
        overlay.height = canvas.height;
        fabricCanvas.setWidth(canvas.width);
        fabricCanvas.setHeight(canvas.height);
        fabricCanvas.renderAll();

        const renderContext = { canvasContext: ctx, viewport };
        await page.render(renderContext).promise;

        // if we have preload JSON (existing annotation), load it (once)
        const preload = (window as any).__PRELOAD_FABRIC_JSON__;
        if (preload) {
            fabricCanvas.loadFromJSON(preload, () => fabricCanvas.renderAll());
            (window as any).__PRELOAD_FABRIC_JSON__ = null;
        }
    }

    // rerender when pdf / page / scale / fabric ready
    useEffect(() => {
        renderPage(pageNumber);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [pdfDoc, pageNumber, scale, fabricCanvas]);

    // tool switching
    useEffect(() => {
        if (!fabricCanvas) return;
        // reset
        fabricCanvas.isDrawingMode = false;
        setIsErasing(false);

        if (tool === "draw") {
            fabricCanvas.freeDrawingBrush = new fabric.PencilBrush(fabricCanvas);
            fabricCanvas.freeDrawingBrush.width = 3;
            fabricCanvas.freeDrawingBrush.color = "#b91c1c";
            fabricCanvas.isDrawingMode = true;
        } else if (tool === "erase") {
            // Erase by setting globalCompositeOperation on brush
            const EraseBrush = new (fabric as any).PencilBrush(fabricCanvas);
            (EraseBrush as any).strokeLineCap = "round";
            EraseBrush.width = 20;
            (EraseBrush as any)._finalizeAndAddPath = function () {
                const ctx = this.canvas.getContext();
                const prev = ctx.globalCompositeOperation;
                ctx.globalCompositeOperation = "destination-out";
                (fabric.Canvas.prototype as any)._finalizePath.call(this.canvas);
                ctx.globalCompositeOperation = prev;
            };
            (fabricCanvas as any).freeDrawingBrush = EraseBrush;
            fabricCanvas.isDrawingMode = true;
            setIsErasing(true);
        } else if (tool === "text") {
            // add text on click
            const handler = (opt: any) => {
                const pointer = fabricCanvas.getPointer(opt.e);
                const t = new fabric.IText("Teks", {
                    left: pointer.x,
                    top: pointer.y,
                    fill: "#0f172a",
                    fontSize: 18,
                });
                fabricCanvas.add(t);
                fabricCanvas.setActiveObject(t);
                fabricCanvas.off("mouse:down", handler);
            };
            fabricCanvas.off("mouse:down"); // avoid stacking
            fabricCanvas.on("mouse:down", handler);
        } else {
            // pan (no drawing)
        }
    }, [tool, fabricCanvas]);

    function handleUndo() {
        if (!fabricCanvas) return;
        const active = fabricCanvas.getActiveObject();
        if (active) {
            fabricCanvas.remove(active);
        } else {
            const objs = fabricCanvas.getObjects();
            if (objs.length) {
                fabricCanvas.remove(objs[objs.length - 1]);
            }
        }
        fabricCanvas.discardActiveObject();
        fabricCanvas.requestRenderAll();
    }

    // simple redo is non-trivial; here we just offer "undo last"
    function handleClear() {
        if (!fabricCanvas) return;
        fabricCanvas.clear();
    }

    async function handleSave() {
        if (!fabricCanvas) return;
        const json = fabricCanvas.toJSON();
        const payload = {
            page: pageNumber,
            scale,
            fabric: json,
        };
        setStatus("Saving…");
        try {
            await saveAnnotation(documentId, patientId, payload);
            setStatus("Saved.");
        } catch (e: any) {
            setStatus(`Save failed: ${e?.message || e}`);
        }
    }

    return (
        <div className="w-full">
            {/* top toolbar */}
            <div className="flex items-center justify-center gap-4 my-4">
                <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/pdf"
                    onChange={(e) => {
                        const f = e.target.files?.[1] ?? e.target.files?.[0];
                        if (f) openPdf(f);
                    }}
                    className="hidden"
                />
                <button className="px-3 py-2 rounded bg-emerald-700 text-white" onClick={() => fileInputRef.current?.click()}>
                    Upload PDF
                </button>

                <div className="text-sm text-slate-600">{status}</div>
            </div>

            {/* canvas region */}
            <div className="relative mx-auto" style={{ background: "#fff", borderRadius: 16, boxShadow: "0 10px 30px rgba(16,24,40,.08)", padding: 12 }}>
                <div className="absolute -top-10 left-1/2 -translate-x-1/2 flex gap-4 text-slate-700">
                    {/* mimic the small undo/redo icons area in your screenshot */}
                    <button title="Undo" onClick={handleUndo}>↶</button>
                    <button title="Clear" onClick={handleClear}>⌫</button>
                </div>

                <div className="relative">
                    <canvas ref={pdfCanvasRef} id="pdf-canvas" />
                    <canvas id="anno-overlay" style={{ position: "absolute", left: 0, top: 0 }} />
                </div>
            </div>

            {/* page controls */}
            {pdfDoc && (
                <div className="flex items-center justify-center gap-3 mt-3">
                    <button
                        className="px-3 py-1 rounded bg-slate-200"
                        onClick={() => setPageNumber((n) => Math.max(1, n - 1))}
                        disabled={pageNumber <= 1}
                    >
                        Prev
                    </button>
                    <span className="text-sm text-slate-600">
                        {pageNumber} / {pageCount}
                    </span>
                    <button
                        className="px-3 py-1 rounded bg-slate-200"
                        onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))}
                        disabled={pageNumber >= pageCount}
                    >
                        Next
                    </button>

                    <label className="ml-4 text-sm text-slate-600">
                        Zoom
                        <input
                            type="range" min={0.8} max={2} step={0.1}
                            value={scale}
                            onChange={(e) => setScale(parseFloat(e.target.value))}
                            className="ml-2 align-middle"
                        />
                    </label>
                </div>
            )}

            {/* bottom tools like your screenshot */}
            <div className="fixed bottom-4 left-1/2 -translate-x-1/2 bg-white/90 backdrop-blur-md rounded-xl shadow-lg px-4 py-2 flex gap-4">
                <ToolBtn active={tool === "text"} onClick={() => setTool("text")} icon="T" label="Teks" />
                <ToolBtn active={tool === "draw"} onClick={() => setTool("draw")} icon="✎" label="Draw" />
                <ToolBtn active={tool === "erase"} onClick={() => setTool("erase")} icon="⌫" label="Erase" />
                <ToolBtn active={false} onClick={handleSave} icon="⎘" label="Save" />
            </div>
        </div>
    );
}

function ToolBtn({ active, onClick, icon, label }: {
    active: boolean; onClick: () => void; icon: string; label: string;
}) {
    return (
        <button
            onClick={onClick}
            className={`px-3 py-2 rounded-md ${active ? "bg-emerald-700 text-white" : "bg-slate-100 text-slate-800"}`}
            title={label}
        >
            <span className="inline-block w-5 text-center">{icon}</span>
            <span className="ml-2 text-sm">{label}</span>
        </button>
    );
}
