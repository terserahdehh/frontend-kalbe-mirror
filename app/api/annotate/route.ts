const BASE = process.env.NEXT_PUBLIC_ANNOTATION_API_BASE
  ?? "http://localhost:8000"; // ← change if needed

export async function saveAnnotation(documentId: string|number, patientId: string|number, data: any) {
  const url = `${BASE}/annotation/documents/${documentId}/patients/${patientId}/annotations/`; // maps to create_drawing_annotation
  const r = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "include",
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function updateAnnotation(documentId: string|number, patientId: string|number, annotationId: string|number, data: any) {
  const url = `${BASE}/annotation/documents/${documentId}/patients/${patientId}/annotations/${annotationId}/`;
  const r = await fetch(url, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    credentials: "include",
  });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

export async function getAnnotation(documentId: string|number, patientId: string|number, annotationId: string|number) {
  const url = `${BASE}/documents/${documentId}/patients/${patientId}/annotations/${annotationId}/`;
  const r = await fetch(url, { credentials: "include" });
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}
