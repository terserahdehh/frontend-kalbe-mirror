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

function fmtDate(iso: string): string {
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
                        <div className={styles.thumb}>CSV</div>


                        <div className={styles.info}>
                            <div className={styles.rowTop}>
                                <h3 className={styles.name}>{f.name || "Dokumen"}</h3>
                                <span className={styles.badge}>csv</span>
                            </div>

                            <div className={styles.linkRow}>
                                {process.env.NEXT_PUBLIC_SUPABASE_URL ? (
                                    <a
                                        className={styles.link}
                                        href={`${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${f.bucket}/${f.path}`}
                                        target="_blank" rel="noreferrer"
                                    >
                                        Buka
                                    </a>
                                ) : null}
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </div>
    );

}