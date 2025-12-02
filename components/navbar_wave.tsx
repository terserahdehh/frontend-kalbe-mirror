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
    <nav className={styles.navbar}>
      {/* Logo on the left */}
      <div className={styles.logoContainer}>
        <Image src="/kalbe-logo-1.svg" alt="KALBE" width={80} height={40} priority />
      </div>

      {/* Navigation links in the center */}
      <div className={styles.menu}>
        <Link className={styles.navlink} href="/dashboard">BERANDA</Link>
        <Link className={styles.navlink} href="/files">BERKAS</Link>
        <Link className={styles.navlink} href="/ocr">OCR</Link>
        <Link className={styles.navlink} href="/predict">PREDIKSI</Link>
        <Link className={styles.navlink} href="/chatbot">CHATBOT</Link>
      </div>

      {/* Icons on the right */}
      <div className={styles.iconsContainer}>
        {/* Notification bell */}
        <div className={styles.navlinkContainer}>
          <Link className={styles.iconButton} href="/notifications" aria-label="Notifikasi">
            <Image src="/notification.svg" alt="Notifikasi" className={styles.notificationIcon} width={20} height={20} />
          </Link>
          {unreadCount > 0 && (
            <span className={styles.badge}>{unreadCount}</span>
          )}
        </div>

        {/* Settings dropdown */}
        <div className={styles.settingsDropdownContainer} ref={dropdownRef}>
          <button 
            className={styles.settingsButton} 
            onClick={toggleSettingsDropdown}
            aria-label="Settings"
          >
            <Image src="/settings.svg" alt="Settings" className={styles.settingsIcon} width={20} height={20} />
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
    </nav>
  )
}
