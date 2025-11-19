'use client';

import { useState, useCallback, DragEvent, ChangeEvent } from 'react';
import { Navbar } from '@/components/navbar_wave';
import './predict-page.css';

type Row = Record<string, string>;

export default function PredictPage() {
  const [dragging, setDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [downloadId, setDownloadId] = useState<string | null>(null);
  const [downloadFilename, setDownloadFilename] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const backend =
    process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, '') ||
    'http://127.0.0.1:8000';

  const reset = () => {
    setFile(null);
    setRows([]);
    setError(null);
    setDownloadId(null);
    setDownloadFilename(null);
    setDragging(false);
  };

  const validateCsv = (f: File) => {
    if (!f.name.toLowerCase().endsWith('.csv')) {
      throw new Error('Silakan pilih file dengan ekstensi .csv.');
    }
    const MAX = 20 * 1024 * 1024;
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
      setDownloadId(null);
      setDownloadFilename(null);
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
      setDownloadId(null);
      setDownloadFilename(null);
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
    setDownloadId(null);
    setDownloadFilename(null);

    const form = new FormData();
    form.append('file', file);

    try {
      const resp = await fetch(`${backend}/api/predict-csv/`, {
        method: 'POST',
        body: form,
        credentials: 'include',
      });

      const raw = await resp.text();

      if (!resp.ok) {
        try {
          const j = JSON.parse(raw);
          if (resp.status === 403) {
            throw new Error(
              j.detail || 'Silakan login terlebih dahulu sebelum memprediksi.'
            );
          }
          throw new Error(j.detail || JSON.stringify(j));
        } catch {
          if (resp.status === 403) {
            throw new Error('Silakan login terlebih dahulu sebelum memprediksi.');
          }
          throw new Error(raw || 'Prediction failed.');
        }
      }

      const data = JSON.parse(raw);
      setRows(Array.isArray(data?.rows) ? data.rows : []);
      setDownloadId(data?.download_id ?? null);
      setDownloadFilename(data?.download_filename ?? null);
    } catch (err: any) {
      setError(err.message || 'Terjadi kesalahan.');
    } finally {
      setLoading(false);
    }
  }, [file, backend]);

  const downloadResults = useCallback(async () => {
    if (!downloadId) return;
    setDownloading(true);
    setError(null);
    try {
      const resp = await fetch(
        `${backend}/api/predict-csv/download/${downloadId}/`,
        {
          method: 'GET',
          credentials: 'include',
        }
      );
      if (resp.status === 404) {
        throw new Error('Link unduhan kedaluwarsa. Jalankan prediksi ulang.');
      }
      if (!resp.ok) {
        throw new Error('Gagal mengunduh hasil.');
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = downloadFilename || 'predictions.csv';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setError(err.message || 'Gagal mengunduh hasil.');
    } finally {
      setDownloading(false);
    }
  }, [backend, downloadId, downloadFilename]);

  const headers = rows.length ? Object.keys(rows[0]) : [];

  return (
    <div className="predict-page">
      <Navbar />

      <main className="predict-main">
        <p className="predict-intro">
          Unggah file CSV di sini, atau klik browse. Kemudian tekan{' '}
          <span>“Jalankan Prediksi”</span>. Kami tidak menyimpan file Anda.
        </p>

        <section
          className={`predict-upload-card ${
            dragging ? 'predict-upload-dragging' : ''
          }`}
          onDrop={onDrop}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
        >
          <div className="predict-upload-header">
            <h1 className="predict-upload-title">Unggah file CSV Anda di sini</h1>
            <p className="predict-upload-subtitle">Kami tidak menyimpan file Anda</p>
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

          <button
            type="button"
            onClick={downloadResults}
            disabled={!downloadId || downloading}
            className={`predict-run-btn ${
              !downloadId || downloading ? 'predict-run-disabled' : ''
            }`}
          >
            {downloading ? 'Mengunduh…' : 'Unduh Hasil'}
          </button>

          {error && <span className="predict-error">{error}</span>}
        </div>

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
