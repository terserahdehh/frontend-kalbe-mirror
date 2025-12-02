"use client"

import React, { useEffect, useState, useRef } from "react"
import Link from "next/link"
import Image from "next/image"
import { useRouter } from "next/navigation"
import styles from "./css/navbar.module.css"

export function Navbar() {
  const [unreadCount, setUnreadCount] = useState(0)
  const [isSettingsDropdownOpen, setIsSettingsDropdownOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const router = useRouter()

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

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsSettingsDropdownOpen(false)
      }
    }

    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [])

  const handleLogout = async () => {
    try {
      const response = await fetch("/api/authentication/logout", {
        method: "POST",
        credentials: "include",
      })

      if (!response.ok) {
        throw new Error("Logout gagal")
      }

      // Redirect to landing page after logout
      router.replace("/")
    } catch (error) {
      console.error("Logout gagal:", error)
    }
  }

  const toggleSettingsDropdown = () => {
    setIsSettingsDropdownOpen(!isSettingsDropdownOpen)
  }

  return (
    <div className={styles.navbar}>
        <Image src="/wave-background-short.svg" alt="" aria-hidden="true" className={styles.waveBackground} width={1920} height={200} priority />

        <h1 className={styles.title}>K-SCAN</h1>

        {/* Navigation links */}
        <div className={styles.menu}>
          <div className={styles.navlinkContainer}>
            <Link className={styles.navlink} href="/notifications">
                <Image src="/notification.svg" alt="Notifikasi" aria-hidden="true" className={styles.notificationIcon} width={24} height={24} />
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
            
            {/* Settings dropdown */}
            <div className={styles.settingsDropdownContainer} ref={dropdownRef}>
              <button 
                className={styles.settingsButton} 
                onClick={toggleSettingsDropdown}
                aria-label="Settings"
              >
                <Image src="/settings.svg" alt="Settings" className={styles.settings} width={24} height={24} />
              </button>
              
              {isSettingsDropdownOpen && (
                <div className={styles.settingsDropdown}>
                  <Link 
                    href="/user_settings" 
                    className={styles.dropdownItem}
                    onClick={() => setIsSettingsDropdownOpen(false)}
                  >
                    Settings
                  </Link>
                  <Link 
                    href="/user_settings/change-password" 
                    className={styles.dropdownItem}
                    onClick={() => setIsSettingsDropdownOpen(false)}
                  >
                    Ubah Password
                  </Link>
                  <button 
                    className={styles.dropdownItem}
                    onClick={handleLogout}
                  >
                    Logout
                  </button>
                </div>
              )}
            </div>
        </div>
    </div>
  )
}
