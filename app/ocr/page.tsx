"use client"

import { useRef, useState, type KeyboardEvent } from "react"
import styles from "./page.module.css"

type StructuredData = Record<string, any>

const ENDPOINT = "/api/ocr"
const CSV_EXPORT_ENDPOINT = "/api/csv-export"

function coerceToStrings(data: StructuredData) {
  if (!data || typeof data !== "object") return data

  const ensureObj = (o: unknown) => (o && typeof o === "object" ? (o as Record<string, any>) : {})
  const dem = ensureObj((data as any).DEMOGRAPHY)
  const vit = ensureObj((data as any).VITAL_SIGNS)

  const toStr = (v: any) => (v == null ? v : String(v))
  ;["weight_kg", "height_cm", "bmi"].forEach((k) => {
    if (k in dem) dem[k] = toStr(dem[k])
  })
  ;["systolic_bp", "diastolic_bp", "heart_rate"].forEach((k) => {
    if (k in vit) vit[k] = toStr(vit[k])
  })

  return { ...data, DEMOGRAPHY: dem, VITAL_SIGNS: vit }
}

export default function Page() {
  const inputRef = useRef<HTMLInputElement>(null)
  const dropRef = useRef<HTMLLabelElement>(null)

  const [visible, setVisible] = useState(false)
  const [meta, setMeta] = useState<string>("")
  const [prettyJson, setPrettyJson] = useState<string>("{}")
  const [lastFileName, setLastFileName] = useState<string>("")
  const [exporting, setExporting] = useState(false)

  const onKeyDownDrop = (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault()
      inputRef.current?.click()
    }
  }

  const onChangeFile = async () => {
    const file = inputRef.current?.files?.[0]
    if (file) {
      setLastFileName(file.name)
      await handleUpload(file)
    }
  }

  async function handleUpload(file: File) {
    setVisible(true)
    setMeta("Memproses…")
    setPrettyJson("")

    const form = new FormData()
    form.append("pdf", file)

    try {
      const res = await fetch(ENDPOINT, { method: "POST", body: form })
      if (!res.ok) throw new Error("Gagal memproses dokumen")

      const data = await res.json()
      const coerced = coerceToStrings(data.structured_data ?? {})
      const pretty = JSON.stringify(coerced, null, 2)
      setPrettyJson(pretty)

      const t = data.processing_time != null ? `${data.processing_time}s` : "—"
      const errSpan = data.error ? ` • <span style="color:#b42318">Error: ${String(data.error)}</span>` : ""
      setMeta(`Berkas: <strong>${file.name}</strong> • Waktu proses: <strong>${t}</strong>${errSpan}`)
    } catch (err: any) {
      setMeta(err?.message ?? "Terjadi kesalahan")
      setPrettyJson("{}")
    }
  }

  const onDownload = () => {
    const blob = new Blob([prettyJson], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = Object.assign(document.createElement("a"), {
      href: url,
      download: (lastFileName || "hasil").replace(/\.[^.]+$/, "") + ".json",
    })
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const onExportCSV = async () => {
    try {
      setExporting(true)
      const jsonText = prettyJson && prettyJson.trim()
      if (!jsonText || jsonText === "{}") {
        setMeta("Tidak ada data untuk diekspor")
        return
      }
      let payload: any
      try {
        payload = JSON.parse(jsonText)
      } catch {
        setMeta("Format JSON tidak valid untuk ekspor")
        return
      }

      const res = await fetch(CSV_EXPORT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "text/csv" },
        body: JSON.stringify(payload),
      })

      if (!res.ok) {
        const text = await res.text()
        throw new Error(text || "Gagal mengekspor CSV")
      }

      const blob = await res.blob()
      const cd = res.headers.get("content-disposition") || ""
      const match = cd.match(/filename="?([^";]+)"?/i)
      const base = (lastFileName || "hasil").replace(/\.[^.]+$/, "")
      const filename = match?.[1] || `${base}.csv`

      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement("a"), { href: url, download: filename })
      document.body.appendChild(a)
      a.click()
      a.remove()
      URL.revokeObjectURL(url)
    } catch (err: any) {
      setMeta(err?.message ?? "Terjadi kesalahan saat ekspor CSV")
    } finally {
      setExporting(false)
    }
  }

  const onClear = () => {
    setVisible(false)
    setPrettyJson("{}")
    setMeta("")
    if (inputRef.current) inputRef.current.value = ""
  }

  return (
    <>
      {/* NAVBAR */}
      <header className={styles.navbar}>
        <div className={styles.brand}>K-SCAN</div>

        <nav className={styles.navlinks}>
          <a className={`${styles.navlink} ${styles.navlinkActive}`} href="#">
            Home
          </a>
          <a className={styles.navlink} href="#">
            Files
          </a>
          <a className={styles.navlink} href="#">
            Trials
          </a>
          <a className={styles.navlink} href="#">
            Chatbot
          </a>
        </nav>

        <a
          href="#"
          onClick={(e) => {
            e.preventDefault()
            if (typeof window !== "undefined") window.history.back()
          }}
          className={styles.backbtn}
          aria-label="Kembali"
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </a>

        <div className={styles.title}>Semua / Trial Docs</div>
      </header>

      {/* CONTENT */}
      <main>
        <section className={styles.content}>
          {/* Info icon */}
          <a className={styles.infoBtn} href="#" aria-label="Info">
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="16" x2="12" y2="12"></line>
              <circle cx="12" cy="8" r="1"></circle>
            </svg>
          </a>

          {/* Uploader */}
          <label
            className={styles.drop}
            htmlFor="pdfInput"
            id="dropZone"
            tabIndex={0}
            ref={dropRef}
            onKeyDown={onKeyDownDrop}
          >
            <div className={styles.plus} aria-hidden="true">
              <svg
                width="30"
                height="30"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <line x1="12" y1="5" x2="12" y2="19"></line>
                <line x1="5" y1="12" x2="19" y2="12"></line>
              </svg>
            </div>
            <small className={styles.dropCaption}>
              Mengunggah
              <br />
              berkas baru
            </small>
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

        {/* Result */}
        {visible && (
          <section id="resultPanel" className={styles.panel} aria-live="polite">
            <h3>Hasil Ekstraksi</h3>
            <div
              className={styles.meta}
              id="meta"
              /* eslint-disable-next-line react/no-danger */
              dangerouslySetInnerHTML={{ __html: meta }}
            />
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
              <button className={`${styles.btn} ${styles.btnSecondary}`} type="button" id="clearBtn" onClick={onClear}>
                Bersihkan
              </button>
            </div>
          </section>
        )}
      </main>
    </>
  )
}
