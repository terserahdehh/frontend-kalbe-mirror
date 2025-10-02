// app/documents/page.tsx
"use client";

import Link from "next/link";

export default function DocumentsPage() {
  return (
    <main className="p-6">
      <h1 className="text-xl font-semibold mb-4">Documents</h1>
      <ul className="list-disc ml-6 space-y-2">
        <li>
          <Link href={{ pathname: "/annotate", query: { documentId: 1, patientId: 101 } }}>
            Annotate Doc 1 – Patient 101
          </Link>
        </li>
        <li>
          <Link href={{ pathname: "/annotate", query: { documentId: 1, patientId: 102 } }}>
            Annotate Doc 1 – Patient 102
          </Link>
        </li>
      </ul>
    </main>
  );
}
