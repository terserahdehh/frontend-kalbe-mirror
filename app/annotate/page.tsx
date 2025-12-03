"use client"
import Image from "next/image";
import { useState } from "react";
import { Navbar } from "@/components/navbar_wave";
import styles from "./page.module.css";

export default function AnnotationsPage() {
  const [zoom, setZoom] = useState(100);

  return (
    <>
      <Navbar />
      <main className={styles.container}>
        {/* LEFT COLUMN */}
        <div className={styles.leftCol}>
          <div>
            <div className={styles.zoomLabel}>Zoom</div>
            <input
              className={styles.zoomSlider}
              type="range"
              min={10}
              max={200}
              value={zoom}
              onChange={(e) => setZoom(Number(e.target.value))}
            />
            <div className={styles.pageArrows}>
              <button className={styles.arrowBtn} aria-label="Previous page">
                <Image src="/chev-left.svg" alt="prev" width={16} height={16} />
              </button>
              <button className={styles.arrowBtn} aria-label="Next page">
                <Image src="/chev-right.svg" alt="next" width={16} height={16} />
              </button>
            </div>
          </div>

          <div className={styles.pdfWindow} role="region" aria-label="PDF viewer">
            <div className={styles.pdfInnerPlaceholder}>
              PDF content
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN */}
        <aside className={styles.rightCol}>
          {/* Upload box */}
          <div className={styles.uploadBox}>
            <div className={styles.uploadIcon}>+</div>
            <div className={styles.uploadText}>Mengunggah berkas baru</div>
          </div>

          {/* Toolbar */}
          <div className={styles.toolbar}>
            <button className={styles.toolBtn} title="Pan">
              <Image src="/Move.svg" alt="Pan" width={24} height={24} className={styles.toolIcon} />
            </button>
            <button className={styles.toolBtn} title="Pen">
              <Image src="/Pencil.svg" alt="Pen" width={24} height={24} className={styles.toolIcon} />
            </button>
            <button className={styles.toolBtn} title="Rectangle">
              <Image src="/Rectangle.svg" alt="Rectangle" width={24} height={24} className={styles.toolIcon} />
            </button>
            <button className={styles.toolBtn} title="Erase">
              <Image src="/Erase.svg" alt="Erase" width={24} height={24} className={styles.toolIcon} />
            </button>
            <button className={styles.toolBtn} title="Restart">
              <Image src="/Restart.svg" alt="Restart" width={24} height={24} className={styles.toolIcon} />
            </button>
          </div>

          {/* OCR JSON */}
          <div className={styles.ocrBox} aria-label="OCR JSON Editable">
            <textarea className={styles.ocrTextarea} defaultValue={`{\n  "DEMOGRAPHY": [\n    {\n      "subject_initials": "ABCD",\n      "sin": "1234",\n      "study_drug": "Cefixime 50 mg",\n      "screening_date": "20/AUG/2024"\n    }\n  ]\n}`} />
          </div>

          {/* OCR Buttons */}
          <div className={styles.ocrButtons}>
            <button className={styles.btn}>Format</button>
            <button className={styles.btn}>Unduh JSON Asli</button>
            <button className={styles.btn}>Unduh JSON Edit</button>
            <button className={`${styles.btn} ${styles.btnSave}`}>Simpan ke Dokumen</button>
          </div>

          {/* Komentar */}
          <div className={styles.komentar}>
            <input
              className={styles.inputName}
              type="text"
              placeholder="Nama Anda"
            />
            <textarea
              className={styles.textareaComment}
              placeholder="Tulis Komentar..."
            />
          </div>
        </aside>
      </main>
    </>
  );
}