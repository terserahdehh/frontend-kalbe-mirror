"use client";

import { useSearchParams, useRouter } from "next/navigation";
import dynamic from "next/dynamic";

const PdfAnnotator = dynamic(() => import("@/components/pdf-annotator"), { ssr: false });

export default function AnnotatePage() {
  const sp = useSearchParams();
  const router = useRouter();

  const documentId = sp.get("documentId");
  const patientId  = sp.get("patientId");
  const annotationId = sp.get("anno"); // optional

  // If params are missing, you can show a tiny chooser or redirect.
  if (!documentId || !patientId) {
    return (
      <main className="min-h-[100svh] grid place-items-center p-6">
        <div className="max-w-md w-full space-y-3 text-center">
          <h1 className="text-xl font-semibold">Select a document & patient</h1>
          <p className="text-sm text-slate-600">
            Open this page as <code>/annotate?documentId=12&patientId=34</code>
          </p>
          <button
            className="mt-2 rounded bg-emerald-700 text-white px-4 py-2"
            onClick={() => router.push("/documents")} // or your own picker
          >
            Go to documents
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[100svh] bg-[#f6f7f9]">
      <div className="max-w-5xl mx-auto px-4 pt-6">
        <h1 className="text-center text-xl font-bold mb-4">MENGEDIT</h1>
        <PdfAnnotator
          documentId={documentId}
          patientId={patientId}
          initialAnnotationId={annotationId ?? undefined}
        />
      </div>
    </main>
  );
}
