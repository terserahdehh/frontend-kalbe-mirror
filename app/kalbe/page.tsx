"use client"

import styles from "./page.module.css"
import { WaveBanner } from "@/components/wave-banner"
import { useRouter } from "next/navigation"

export default function Home() {
    const router = useRouter()

    return (
        <div className={styles.page}>
            <div className={styles.waveContainer}>
              <WaveBanner />
            </div>
            
            <section className={styles.hero} aria-labelledby="landing-title">
                <img
                    src="/kalbe-logo-1.svg"
                    alt="Kalbe DNA logo"
                    className={styles.heroLogo}
                />
                <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
            </section>

            <div className={styles.actions} aria-label="Primary actions">
                <button
                    type="button"
                    onClick={() => router.push("authentication/login")}
                    className={styles.loginBtn}
                >
                    Login
                </button>

                <button
                    type="button"
                    onClick={() => router.push("authentication/register")}
                    className={styles.registerBtn}
                >
                    Daftar
                </button>
            </div>
        </div>
    )
}