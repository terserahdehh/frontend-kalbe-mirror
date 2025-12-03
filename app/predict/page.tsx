'use client';

import { useState, useCallback, DragEvent, ChangeEvent } from 'react';

// ✅ Import shared components
import { Navbar } from '@/components/navbar_wave';
import { FeatureTracker } from '@/components/feature-tracker';

// ✅ Import page CSS (plain global file)
import './predict-page.css';

type Row = Record<string, string>;

export default function PredictPage() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const backend =
    process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, '') ||
    'http://127.0.0.1:8000';

  const reset = () => {
    setFile(null);
    setRows([]);
    setError(null);
    setDragging(false);
  };

  const validateCsv = (f: File) => {
    if (!f.name.toLowerCase().endsWith('.csv')) {
      throw new Error('Silakan pilih file dengan ekstensi .csv.');
    }
    const MAX = 20 * 1024 * 1024; // 20MB
    if (f.size > MAX) {
      throw new Error('Ukuran CSV terlalu besar (maksimal 20MB).');
    }
  };

  const onPickFile = (e: ChangeEvent<HTMLInputElement>) => {
    setError(null);
    const f = e.target.files?.[0];
    if (!f) return;
    try {
      validateCsv(f);
      setFile(f);
    } catch (err: any) {
      setError(err.message);
      setFile(null);
    }
  };

  const onDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(true);
  };

  const onDragLeave = () => setDragging(false);

  const onDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    setError(null);
    const f = e.dataTransfer.files?.[0];
    if (!f) return;
    try {
      validateCsv(f);
      setFile(f);
    } catch (err: any) {
      setError(err.message);
      setFile(null);
    }
  };

  const runPrediction = useCallback(async () => {
    if (!file) return;
    setLoading(true);
    setError(null);
    setRows([]);

    const form = new FormData();
    form.append('file', file);

    try {
      const resp = await fetch(`${backend}/api/predict-csv/`, {
        method: 'POST',
        body: form,
      });

      const raw = await resp.text();

      if (!resp.ok) {
        try {
          const j = JSON.parse(raw);
          throw new Error(j.detail || JSON.stringify(j));
        } catch {
          throw new Error(raw || 'Prediction failed.');
        }
      }

      const data = JSON.parse(raw);
      setRows(Array.isArray(data?.rows) ? data.rows : []);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }, [file, backend]);

  // ✅ Download hasil prediksi sebagai CSV
  const downloadResults = useCallback(() => {
    if (!rows.length) return;

    const headers = Object.keys(rows[0] || {});

    const escapeCsv = (value: string | null | undefined) => {
      const s = value ?? '';
      // kalau ada koma, kutip, atau newline → wrap pakai "..."
      if (/[",\n]/.test(s)) {
        return `"${s.replace(/"/g, '""')}"`;
      }
      return s;
    };

    const lines: string[] = [];
    // header
    lines.push(headers.join(','));
    // data
    for (const row of rows) {
      const line = headers.map((h) => escapeCsv(row[h])).join(',');
      lines.push(line);
    }

    const csvContent = lines.join('\r\n');
    const blob = new Blob([csvContent], {
      type: 'text/csv;charset=utf-8;',
    });

    const defaultName =
      file?.name?.replace(/(\.csv)?$/i, '_predictions.csv') ||
      'predictions.csv';

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', defaultName);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }, [rows, file]);

  const headers = rows.length ? Object.keys(rows[0]) : [];

  return (
    <div className="predict-page">
      <FeatureTracker />
      {/* ✅ Green Navbar and Wave */}
      <Navbar />

      <main className="predict-main">
        <p className="predict-intro">
          Unggah file CSV di sini, atau klik browse. Kemudian tekan{' '}
          <span>“Jalankan Prediksi”</span>. Kami tidak menyimpan file Anda.
        </p>

        {/* Upload box */}
        <section
          className={`predict-upload-card ${
            dragging ? 'predict-upload-dragging' : ''
          }`}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          <div className="predict-upload-header">
            <h1 className="predict-upload-title">
              Unggah file CSV Anda di sini
            </h1>
            <p className="predict-upload-subtitle">
              Kami tidak menyimpan file Anda
            </p>
          </div>

          <div className="predict-browse-row">
            <label className="predict-browse-btn">
              <input
                type="file"
                accept=".csv,text/csv"
                className="predict-input-hidden"
                onChange={onPickFile}
              />
              Klik browse
            </label>
          </div>

          {file && (
            <div className="predict-file-strip">
              <div className="predict-file-info">
                <div className="predict-file-name" title={file.name}>
                  {file.name}
                </div>
                <div className="predict-file-size">
                  {(file.size / 1024).toFixed(1)} KB
                </div>
              </div>
              <button
                type="button"
                onClick={reset}
                className="predict-file-reset"
              >
                Reset
              </button>
            </div>
          )}
        </section>

        {/* Action buttons */}
        <div className="predict-actions">
          <button
            onClick={runPrediction}
            disabled={!file || loading}
            className={`predict-run-btn ${
              !file || loading ? 'predict-run-disabled' : ''
            }`}
          >
            {loading ? 'Menjalankan…' : 'Jalankan Prediksi'}
          </button>

          {/* ✅ Tombol "Simpan / Download" hasil */}
          <button
            type="button"
            onClick={downloadResults}
            disabled={!rows.length}
            className={`predict-run-btn ${
              !rows.length ? 'predict-run-disabled' : ''
            }`}
          >
            Unduh Hasil
          </button>

          {error && <span className="predict-error">{error}</span>}
        </div>

        {/* Results Table */}
        {rows.length > 0 && (
          <section className="predict-results">
            <h2 className="predict-results-title">Hasil</h2>
            <div className="predict-table-wrap">
              <table className="predict-table">
                <thead>
                  <tr>
                    {headers.map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={i % 2 === 0 ? 'even' : 'odd'}>
                      {headers.map((h) => (
                        <td key={h}>{r[h]}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
