"use client"

import { useEffect, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/navbar_wave"
import RecentFiles from "@/components/recent-files";
import { Footer } from "@/components/footer"
import { getRecentFeatures } from "@/app/lib/recentFeatures"
import styles from "./page.module.css"

type RecentFeature = {
    name: string;
    icon: string;
    href: string;
    timestamp: number;
};

export default function Dashboard() {
    const [displayName, setDisplayName] = useState("USER");
    const [recentFeatures, setRecentFeatures] = useState<RecentFeature[]>([]);
    const [isTutorialExpanded, setIsTutorialExpanded] = useState(true);

    useEffect(() => {
        async function fetchUser() {
        try {
            const res = await fetch(`/api/dashboard/user/`, {
            credentials: "include",
            });
            
            console.log("User response status:", res.status)
            const text = await res.text()
            console.log("User response body:", text)
            
            if (!res.ok) throw new Error("Failed to fetch user info");
            const data = JSON.parse(text);
            // Use display_name if available, otherwise fall back to username
            if (data.display_name) setDisplayName(data.display_name);
            else if (data.username) setDisplayName(data.username);
        } catch (err) {
            console.error("Error fetching user:", err);
        }
        }

        fetchUser();
        
        // Load recent features
        const features = getRecentFeatures();
        setRecentFeatures(features);
    }, []);
    
    return (
        <div className={styles.page}>
            <Navbar />
            
            <div className={styles.contentContainer}>
                <h1 className={styles.welcomeTitle}>
                    Selamat Datang, <span className={styles.username}>{displayName}</span>
                </h1>

                {/* Two column layout */}
                <div className={styles.mainContent}>
                    {/* Left sidebar - RIWAYAT FITUR */}
                    <div className={styles.sidebar}>
                        <h2 className={styles.sectionTitle}>RIWAYAT FITUR</h2>
                        <div className={styles.featureButtons}>
                            {recentFeatures.length > 0 ? (
                                recentFeatures.map((feature, index) => (
                                    <Link key={index} href={feature.href} className={styles.featureButton}>
                                        <svg className={styles.featureIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2"/>
                                            <line x1="9" y1="3" x2="9" y2="21" strokeWidth="2"/>
                                        </svg>
                                        <span>{feature.name}</span>
                                    </Link>
                                ))
                            ) : (
                                <>
                                    <Link href="/ocr" className={styles.featureButton}>
                                        <svg className={styles.featureIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2"/>
                                            <path d="M7 7h6M7 12h8M7 17h4" strokeWidth="2"/>
                                        </svg>
                                        <span>OCR</span>
                                    </Link>
                                    <Link href="/predict" className={styles.featureButton}>
                                        <svg className={styles.featureIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M3 3v18h18" strokeWidth="2"/>
                                            <path d="M18 17l-5-5-4 4-4-4" strokeWidth="2"/>
                                        </svg>
                                        <span>Prediksi</span>
                                    </Link>
                                    <Link href="/chatbot" className={styles.featureButton}>
                                        <svg className={styles.featureIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeWidth="2"/>
                                        </svg>
                                        <span>Chatbot</span>
                                    </Link>
                                    <Link href="/files" className={styles.featureButton}>
                                        <svg className={styles.featureIcon} viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z" strokeWidth="2"/>
                                            <polyline points="13 2 13 9 20 9" strokeWidth="2"/>
                                        </svg>
                                        <span>Berkas</span>
                                    </Link>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Right content - TUTORIAL */}
                    <div className={styles.mainArea}>
                        <div className={styles.tutorialSection}>
                            <div className={styles.tutorialHeader}>
                                <h2 className={styles.sectionTitle}>
                                    TUTORIAL
                                    <button 
                                        className={`${styles.expandButton} ${isTutorialExpanded ? styles.expanded : ''}`}
                                        onClick={() => setIsTutorialExpanded(!isTutorialExpanded)}
                                        aria-label={isTutorialExpanded ? "Sembunyikan tutorial" : "Tampilkan tutorial"}
                                    >
                                        ▼
                                    </button>
                                </h2>
                            </div>
                            
                            {isTutorialExpanded && (
                            <div className={styles.tutorialGrid}>
                                {/* OCR Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2"/>
                                            <path d="M7 7h6M7 12h8M7 17h4" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>OCR</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Buka OCR</li>
                                        <li>Klik tombol &quot;+&quot;</li>
                                        <li>Pilih Berkas</li>
                                        <li>Masukkan Berkas</li>
                                        <li>Unduh JSON/Ekspor CSV/ Simpan ke database</li>
                                    </ol>
                                </div>

                                {/* Prediksi Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M3 3v18h18" strokeWidth="2"/>
                                            <path d="M18 17l-5-5-4 4-4-4" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>Prediksi</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Buka Prediksi</li>
                                        <li>Klik tombol &quot;+&quot;</li>
                                        <li>Pilih Berkas</li>
                                        <li>Masukkan Berkas</li>
                                    </ol>
                                </div>

                                {/* Chatbot Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>Chatbot</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Buka Chatbot</li>
                                        <li>Ketik Pertanyaan</li>
                                        <li>Kirim Pertanyaan</li>
                                        <li>Dapatkan Jawaban</li>
                                    </ol>
                                </div>

                                {/* Anotasi Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <rect x="3" y="3" width="18" height="18" rx="2" strokeWidth="2"/>
                                            <path d="M9 3v18M3 9h18M3 15h18" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>Anotasi</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Masukkan Berkas di OCR</li>
                                        <li>Modifikasi Berkas sesuai keinginan</li>
                                        <li>Simpan Berkas</li>
                                    </ol>
                                </div>

                                {/* Ubah Password Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <rect x="3" y="11" width="18" height="11" rx="2" strokeWidth="2"/>
                                            <path d="M7 11V7a5 5 0 0 1 10 0v4" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>Ubah Password</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Klik tombol Settings</li>
                                        <li>Pilih Ubah Password</li>
                                        <li>Isi semua input</li>
                                        <li>Klik tombol &quot;Ubah Password&quot;</li>
                                    </ol>
                                </div>

                                {/* Hapus Akun Card */}
                                <div className={styles.tutorialCard}>
                                    <div className={styles.cardIcon}>
                                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                                            <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" strokeWidth="2"/>
                                            <circle cx="8.5" cy="7" r="4" strokeWidth="2"/>
                                            <line x1="18" y1="8" x2="23" y2="13" strokeWidth="2"/>
                                            <line x1="23" y1="8" x2="18" y2="13" strokeWidth="2"/>
                                        </svg>
                                    </div>
                                    <h3 className={styles.cardTitle}>Hapus Akun</h3>
                                    <ol className={styles.cardSteps}>
                                        <li>Klik tombol Settings</li>
                                        <li>Pilih Hapus Akun</li>
                                        <li>Masukkan Password</li>
                                        <li>Klik tombol &quot;Hapus Akun&quot;</li>
                                    </ol>
                                </div>
                            </div>
                            )}
                        </div>

                        {/* RIWAYAT BERKAS */}
                        <div className={styles.filesSection}>
                            <h2 className={styles.sectionTitle}>RIWAYAT BERKAS</h2>
                            <div className={styles.rfilesContainer}>
                                <RecentFiles />
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <footer className={styles.footer}>
                <Footer />
            </footer>
        </div>
    )
}