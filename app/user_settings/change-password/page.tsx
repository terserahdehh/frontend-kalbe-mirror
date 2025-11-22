"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Navbar } from "@/components/navbar_wave"
import styles from "./page.module.css"

interface PasswordChangeForm {
  current_password: string
  new_password: string
  confirm_password: string
}

export default function ChangePassword() {
  const [passwordForm, setPasswordForm] = useState<PasswordChangeForm>({
    current_password: "",
    new_password: "",
    confirm_password: ""
  })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const router = useRouter()

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setPasswordForm({ 
      ...passwordForm, 
      [e.target.name]: e.target.value 
    })
  }

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage("")
    setLoading(true)

    // Client-side validation
    if (passwordForm.new_password !== passwordForm.confirm_password) {
      setMessage("❌ Password baru dan konfirmasi password tidak sama")
      setLoading(false)
      return
    }

    if (passwordForm.new_password.length < 8) {
      setMessage("❌ Password baru harus minimal 8 karakter")
      setLoading(false)
      return
    }

    if (passwordForm.new_password === passwordForm.current_password) {
      setMessage("❌ Password baru harus berbeda dari password lama")
      setLoading(false)
      return
    }

    try {
      const response = await fetch("/api/user_settings/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(passwordForm),
        credentials: "include",
      })

      const data = await response.json()

      if (response.ok) {
        // Success
        setMessage("✅ Password berhasil diubah!")
        setPasswordForm({
          current_password: "",
          new_password: "",
          confirm_password: ""
        })
        setLoading(false)
        // Redirect back to settings after success
        setTimeout(() => router.push("/user_settings"), 2000)
      } else {
        if (response.status === 401) {
          setMessage("❌ Sesi Anda telah berakhir. Silakan login kembali.")
          setTimeout(() => {
            // Clear any stored session data and redirect
            globalThis.location.href = "/authentication/login";
          }, 2000)
          return
        }

        // Handle validation errors
        if (data.validation_errors) {
          const errors = Object.values(data.validation_errors).flat()
          setMessage(`❌ ${errors.join(", ")}`)
        } else if (data.message) {
          setMessage(`❌ ${data.message}`)
        } else {
          setMessage("❌ Terjadi kesalahan saat mengubah password")
        }
        setLoading(false)
      }
    } catch (error) {
      console.error("Password change error:", error)
      setMessage("❌ Terjadi kesalahan koneksi. Silakan coba lagi.")
      setLoading(false)
    }
  }

    return (
    <div className={styles.page}>
      <Navbar />
      
      <div className={styles.container}>
        <div className={styles.formSection}>
          <h1 className={styles.title}>Ubah Password</h1>

          <form onSubmit={handlePasswordSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="current_password">Password Lama</label>
              <input
                id="current_password"
                name="current_password"
                type="password"
                placeholder="Isi dengan password lama"
                value={passwordForm.current_password}
                onChange={handlePasswordChange}
                required
                disabled={loading}
                className={styles.input}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="new_password">Password Baru</label>
              <input
                id="new_password"
                name="new_password"
                type="password"
                placeholder="Isi dengan password baru"
                value={passwordForm.new_password}
                onChange={handlePasswordChange}
                required
                disabled={loading}
                minLength={8}
                className={styles.input}
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="confirm_password">Konfirmasi Password Baru</label>
              <input
                id="confirm_password"
                name="confirm_password"
                type="password"
                placeholder="Isi dengan konfirmasi password baru"
                value={passwordForm.confirm_password}
                onChange={handlePasswordChange}
                required
                disabled={loading}
                className={styles.input}
              />
            </div>

            <button
              type="submit"
              className={styles.submitButton}
              disabled={loading}
            >
              {loading ? "Mengubah Password..." : "Ubah Password"}
            </button>

            <button
              type="button"
              className={styles.backToSettingsButton}
              onClick={() => router.push("/user_settings")}
            >
              Kembali ke Settings
            </button>
          </form>

          {message && (
            <div className={`${styles.message} ${message.includes("✅") ? styles.success : styles.error}`}>
              {message}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
