"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import styles from "./css/recent-feature.module.css";

const DJANGO_BASE = process.env.NEXT_PUBLIC_DJANGO_BASE;

type RecentFeature = {
    feature_key?: string;
    key?: string;
    name?: string;
    label?: string;
    title?: string;
    last_used_at?: string;
};

const iconMap: Record<string, { src: string; href?: string }> = {
    ocr: { src: "/csv-icon.svg", href: "/ocr" },
    import_file: { src: "/import-file-icon.svg", href: "/tools/import" },
    annotation: { src: "/annotasi-icon.svg", href: "/annotation" },
    chatbot: { src: "/chatbot-icon.svg", href: "/chat" },
};

const pickKey = (it: RecentFeature) =>
    it.feature_key || it.key || it.name?.toLowerCase().replace(/\s+/g, "_") || "unknown";

const pickLabel = (it: RecentFeature) =>
    it.label || it.title || it.name || it.feature_key || it.key || "Fitur";

export default function RecentFeatures() {
    const [items, setItems] = useState<RecentFeature[] | null>(null);
    const [error, setError] = useState<string | null>(null);
    const router = useRouter();

    useEffect(() => {
        const ac = new AbortController();
        (async () => {
            try {
                const res = await fetch(`${DJANGO_BASE}/dashboard/recent-features/`, {
                    credentials: "include",
                    headers: { Accept: "application/json" },
                });
                if (!res.ok) {
                    setError(res.status === 401 ? "Anda belum masuk. Silakan login." : "Gagal memuat riwayat fitur.");
                    return;
                }
                const data = (await res.json()) as RecentFeature[];
                setItems(Array.isArray(data) ? data.slice(0, 4) : []);
            } catch (e: any) {
                if (e?.name !== "AbortError") setError("Tidak dapat terhubung ke server.");
            }
        })();
        return () => ac.abort();
    }, []);

    const content = useMemo(() => {
        if (error) return <div className={styles.stateMsg}>{error}</div>;
        if (items === null) {
            return (
                <div className={styles.grid}>
                    {Array.from({ length: 4 }).map((_, i) => (
                        <div key={i} className={styles.card}>
                            <div className={`${styles.iconWrap} ${styles.skeleton}`} />
                            <div className={`${styles.label} ${styles.skeletonText}`} />
                        </div>
                    ))}
                </div>
            );
        }
        if (items.length === 0) return <div className={styles.stateMsg}>Belum ada riwayat fitur.</div>;

        return (
            <div className={styles.grid}>
                {items.map((it, idx) => {
                    const key = pickKey(it);
                    const label = pickLabel(it);
                    const mapped = iconMap[key] || {};
                    const href = mapped.href;

                    return (
                        <button
                            key={`${key}-${idx}`}
                            type="button"
                            className={styles.card}
                            onClick={() => href && router.push(href)}
                            aria-label={label}
                        >
                            <div className={styles.iconWrap}>
                                <img src={mapped.src} alt="" width={36} height={36} />
                            </div>
                            <div className={styles.label}>{label}</div>
                        </button>
                    );
                })}
            </div>
        );
    }, [error, items, router]);

    return (
    <section className={styles.section}>
      <h2 className={styles.title}>RIWAYAT FITUR</h2>
      {content}
    </section>
  );
}