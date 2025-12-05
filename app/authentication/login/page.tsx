"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Image from "next/image"
import styles from "./page.module.css"
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long"

export default function Login() {
  const [form, setForm] = useState({ username: "", password: "" })
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const router = useRouter()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setMessage("")
    setLoading(true)
    try {
      const resp = await fetch("/api/authentication/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
        credentials: "include",
      })

      const ct = resp.headers.get("content-type") || ""
      const data = ct.includes("application/json") ? await resp.json() : await resp.text()

      console.log("Login response:", { status: resp.status, data })

      if (!resp.ok) {
        // Check if account requires verification
        if (typeof data === "object" && data.requiresVerification) {
          setMessage("⚠️ Akun belum diverifikasi. Mengarahkan ke halaman verifikasi...")
          setLoading(false)
          // Store username in sessionStorage for OTP page
          sessionStorage.setItem("pendingUsername", data.username || form.username)
          setTimeout(() => router.push("/authentication/verify-otp"), 1500)
          return
        }

        let readable = ""
        if (typeof data === "object" && data.error) readable = data.error
        else readable = typeof data === "string" ? data : JSON.stringify(data)

        if (readable.includes("Invalid credentials"))
          readable = "❌ Username atau password salah. Silakan coba lagi."
        else if (readable.includes("Account not verified"))
          readable = "❌ Akun Anda belum diverifikasi. Silakan cek email Anda."
        else if (readable.includes("locked"))
          readable = "❌ Akun Anda terkunci sementara. Silakan coba lagi nanti."

        setMessage(readable)
        setLoading(false)
        return
      }

      // Success
      setMessage("✅ Login berhasil! Mengarahkan ke dashboard...")
      setTimeout(() => router.push("/dashboard"))
    } catch (err) {
      console.error(err)
      setMessage("❌ Terjadi kesalahan koneksi. Silakan coba lagi.")
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.waveContainer}>
        <WaveBannerWhiteLong />

        <form onSubmit={handleLogin} className={styles.form}>
          <h1 className={styles.registerTitle}>Login</h1>

          <div className={styles.formGroup}>
            <label htmlFor="username">Username</label>
            <input
              id="username"
              name="username"
              placeholder="Isikan username"
              value={form.username}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="password">Kata sandi</label>
            <input
              id="password"
              name="password"
              type="password"
              placeholder="Isikan kata sandi"
              value={form.password}
              onChange={handleChange}
              required
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className={styles.registerButton}
            disabled={loading}
          >
            {loading ? "Logging in..." : "Login"}
          </button>

          <div className={styles.authFooter}>
            Belum punya akun?{" "}
            <a href="/authentication/register" className={styles.loginLink}>
              Daftar
            </a>
          </div>

          <div className={styles.authFooter}>
            <a href="/password-reset" className={styles.loginLink}>
              Lupa password?
            </a>
          </div>
        </form>
      </div>

      <section className={styles.hero}>
        <Image
          src="/kalbe-logo-2.svg"
          alt="Kalbe DNA logo"
          className={styles.heroLogo}
          width={200}
          height={100}
          priority
        />
        <p className={styles.heroSubtitle}>Selamat datang kembali</p>
      </section>

      {message && (
        <div className={styles.messageContainer}>
          <div
            className={
              message.includes("❌")
                ? styles.errorMessage
                : styles.successMessage
            }
          >
            {message}
          </div>
        </div>
      )}

      <div className={styles.foot} />
    </div>
  )
}