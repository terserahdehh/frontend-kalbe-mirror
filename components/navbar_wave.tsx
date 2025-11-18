"use client"

import Link from "next/link"
import { useEffect, useState } from "react"
import { fetchJSON } from "@/app/lib/fetchJSON"
import styles from "./css/navbar.module.css"

export function Navbar() {
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const res = await fetch("/api/notifications/count")
        if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`)
        const data = await res.json()
        setUnreadCount(data.unread_count)
      } catch (error) {
        console.error("Failed to fetch unread notifications count:", error)
      }
    }

    fetchUnreadCount()
  }, [])

  return (
    <div className={styles.navbar}>
        <img src="/wave-background-short.svg" alt="" aria-hidden="true" className={styles.waveBackground}/>

        <h1 className={styles.title}>K-SCAN</h1>

        {/* Navigation links */}
        <div className={styles.menu}>
          <div className={styles.navlinkContainer}>
            <Link className={styles.navlink} href="/notifications">
                <img src="/notification.svg" alt="Notifikasi" aria-hidden="true" className={styles.notificationIcon}/>
            </Link>
            {unreadCount > 0 && (
              <span className={styles.badge}>{unreadCount}</span>
            )}
          </div>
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
