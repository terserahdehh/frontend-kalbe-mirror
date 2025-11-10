"use client"

import Link from "next/link"
import styles from "./css/navbar.module.css"

export function Navbar() {
  return (
    <div className={styles.navbar}>
        <img src="/wave-background-short.svg" alt="" aria-hidden="true" className={styles.waveBackground}/>

        <h1 className={styles.title}>K-SCAN</h1>

        {/* Navigation links */}
        <div className={styles.menu}>
            <Link className={`${styles.navlink}`} href="/dashboard">Beranda</Link>
            <Link className={styles.navlink} href="/files">Berkas</Link>
            <Link className={styles.navlink} href="/ocr">OCR</Link>
            <Link className={styles.navlink} href="/predict">Prediksi</Link>
            <Link className={styles.navlink} href="/chatbot">Chatbot</Link>
            <Link className={styles.navlink} href="/user_settings">
                <img src="/settings.svg" alt="" aria-hidden="true" className={styles.settings}/>
            </Link>
        </div>
    </div>
  )
}