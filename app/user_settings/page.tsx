"use client"

import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar_wave"
import styles from "./page.module.css"

export default function UserSettings() {
  const router = useRouter()

  const handleChangePassword = () => {
    router.push("/user_settings/change-password")
  }

  const handleDeleteAccount = () => {
    console.log("Delete account - to be implemented")
  }

  const handleLogout = async () => {
    try {
      const response = await fetch("/authentication/logout/", {
        method: "POST",
        credentials: "include",
      })

      if (!response.ok) {
        throw new Error("Logout failed")
      }

      router.replace("/login")
    } catch (error) {
      console.error("Logout failed:", error)
    }
  }

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.menuSection}>
          <button className={styles.menuItem} onClick={handleChangePassword}>
            <div className={styles.menuIcon}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <circle cx="12" cy="16" r="1"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            </div>
            <span className={styles.menuText}>Ubah Password</span>
            <div className={styles.menuArrow}>→</div>
          </button>

          <button className={styles.menuItem} onClick={handleDeleteAccount}>
            <div className={styles.menuIcon}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2 2h4a2 2 0 0 1 2 2v2"/>
                <line x1="10" y1="11" x2="10" y2="17"/>
                <line x1="14" y1="11" x2="14" y2="17"/>
              </svg>
            </div>
            <span className={styles.menuText}>Hapus Akun</span>
            <div className={styles.menuArrow}>→</div>
          </button>

          <button className={styles.menuItem} onClick={handleLogout}>
            <div className={styles.menuIcon}>
              <svg width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                <polyline points="16 17 21 12 16 7"/>
                <line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
            </div>
            <span className={styles.menuText}>Logout</span>
            <div className={styles.menuArrow}>→</div>
          </button>

        </div>
      </div>
    </div>
  )
}