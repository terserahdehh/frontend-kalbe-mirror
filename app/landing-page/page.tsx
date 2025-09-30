"use client"

import { useRouter } from "next/navigation"
import styles from "./page.module.css"
import { WaveBanner } from "@/components/wave-banner"

export default function Home() {
    const router = useRouter()

    return (
        <main className={styles.page}>
            <section className={styles.hero} aria-labelledby="landing-title">
                <img src="/kalbe-logo-1.svg" alt="Kalbe DNA logo" className={styles.heroLogo} />
                <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
            </section>

            <div className={styles.actions} aria-label="Primary actions">
                <button
                    type="button"
                    onClick={() => router.push("/login")}
                    className={`${styles.actionBtn} ${styles.actionBtnPrimary}`}
                >
                    Login
                </button>

                <button
                    type="button"
                    onClick={() => router.push("/register")}
                    className={`${styles.actionBtn} ${styles.actionBtnSecondary}`}
                >
                    Daftar
                </button>
            </div>

            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-0">
                <img
                    src="/wave.svg"
                    alt=""
                    aria-hidden="true"
                    className="hidden sm:block w-full h-full" 
                />
                
                <img
                    src="/wave-short.svg"
                    alt=""
                    aria-hidden="true"
                    className="block sm:hidden w-full h-full"
                />
            </div>
        </main>
    )
}
