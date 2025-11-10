"use client";

import * as React from "react";
import styles from "./css/recent-files.module.css";

const DJANGO_BASE = process.env.NEXT_PUBLIC_DJANGO_BASE

type RecentFile = {
    name: string;
    path: string;
    bucket: string;
    size?: number | null;
    updated_at: string | null;
};

function fmtDate(iso: string | null): string {
    if (!iso) return "—";
    const d = new Date(iso);
    if (isNaN(d.getTime()))
        return iso;
    return d.toLocaleString(undefined, {
        year: "2-digit",
        month: "2-digit",
        day: "2-digit",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function extractFileName(name: string): string {
    if (!name) return "Dokumen";
    const parts = name.split("_");
    if (parts.length < 3) return name; 

    const core = parts.slice(2).join("_");
    return core;
}

function fmtSize(bytes: number): string {
    if (!bytes && bytes !== 0) return "—";
    const i = bytes === 0 ? 0 : Math.floor(Math.log(bytes) / Math.log(1024));
    const v = bytes / Math.pow(1024, i);
    return `${v.toFixed((i === 0) ? 0 : 1)} ${["B", "KB", "MB", "GB", "TB"][i]}`;
}

export default function RecentFiles() {
    const [items, setItems] = React.useState<RecentFile[]>([]);
    const [loading, setLoading] = React.useState(true);
    const [error, setError] = React.useState<string | null>(null);

    React.useEffect(() => {
        let abort = false;
        (async () => {
            try {
                const res = await fetch(`${DJANGO_BASE}/recent-files-json/10`, {
                    headers: { Accept: "application/json" }
                });
                if (!res.ok) {
                    setError(`Gagal memuat riwayat (${res.status})`);
                    return;
                }
                const data = await res.json();
                if (!abort) setItems(Array.isArray(data) ? data : []);
            } catch (e: any) {
                if (!abort) setError("Tidak dapat terhubung ke server.");
            } finally {
                if (!abort) setLoading(false);
            }
        })();
        return () => { abort = true; };
    }, []);

    if (loading) {
        return (
            <div className={styles.grid}>
                {Array.from({ length: 8 }).map((_, i) => (
                    <div key={i} className={styles.skeleton} />
                ))}
            </div>
        );
    }
    if (error) {
        return <div className={styles.error}>{error}</div>;
    }
    if (!items.length) {
        return <div className={styles.empty}>Belum ada berkas terbaru.</div>;
    }

    return (
        <div className={styles.container}>
            <div className={styles.header}>
                <h2 className={styles.title}>Riwayat Berkas</h2>
            </div>


            <div className={styles.grid}>
                {items.map((f) => (
                    <article key={`${f.bucket}/${f.path}`} className={styles.card}>
                        <div className={styles.info}>
                            <h3 className={styles.name}>{extractFileName(f.name)}</h3>
                            <p className={styles.date}>{fmtDate(f.updated_at)}</p>

                            <div className={styles.meta}>
                                <div className={styles.metaItem}>
                                    <i className={styles.metaIcon}>📄</i>
                                </div>
                                <div className={styles.metaItem}>CSV</div>
                                <div className={styles.metaDot}></div>
                                <div className={styles.metaItem}>⋯</div>
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );
}