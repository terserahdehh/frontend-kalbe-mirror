"use client"

import Image from "next/image"
import styles from "./page.module.css"
import { useState } from "react"
import { useRouter } from "next/navigation"
import LoadingOverlay from "@/components/loading"

export default function Page() {
  const router = useRouter()
  const [username, setUsername] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)

  // Function to convert technical errors to user-friendly messages
  const getReadableErrorMessage = (errorData: any, statusCode: number): string => {
    // If it's already a plain string, return it
    if (typeof errorData === "string") {
      return errorData
    }

    // If it's an object with error property, extract the error message
    let errorMessage = ""
    if (errorData && typeof errorData === "object" && errorData.error) {
      errorMessage = errorData.error
    } else if (errorData && typeof errorData === "object") {
      errorMessage = JSON.stringify(errorData)
    } else {
      errorMessage = String(errorData)
    }

    // Convert common technical errors to user-friendly messages
    const errorMappings: { [key: string]: string } = {
      "Invalid credentials": "Username atau password salah. Silakan coba lagi.",
      "Account is temporarily locked due to too many failed attempts. Please try again later.": "Akun Anda terkunci karena terlalu banyak percobaan login yang gagal. Silakan coba lagi nanti.",
      "User not found": "Username tidak ditemukan. Pastikan username Anda benar.",
      "Account not verified": "Akun Anda belum diverifikasi. Silakan cek email untuk verifikasi.",
      "Account is locked": "Akun Anda terkunci. Hubungi administrator.",
      "Password expired": "Password Anda sudah kadaluarsa. Silakan reset password.",
      "Invalid username or password": "Username atau password salah. Silakan coba lagi."
    }

    // Check if we have a mapping for this error
    if (errorMappings[errorMessage]) {
      return errorMappings[errorMessage]
    }

    // Default messages based on status code
    switch (statusCode) {
      case 401:
        return "Username atau password salah. Silakan coba lagi."
      case 423:
        return "Akun Anda terkunci karena terlalu banyak percobaan login yang gagal. Silakan coba lagi nanti."
      case 429:
        return "Terlalu banyak percobaan login. Silakan tunggu beberapa menit."
      case 500:
        return "Terjadi kesalahan sistem. Silakan coba lagi nanti."
      default:
        return errorMessage || "Terjadi kesalahan yang tidak dikenal. Silakan coba lagi."
    }
  }

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setLoading(true);
    try {
      const resp = await fetch("/api/authentication/login", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify({ username, password }),
        credentials: "include", // store session cookie in browser
      })

      const ct = resp.headers.get("content-type") || ""
      const body = ct.includes("application/json") ? await resp.json() : await resp.text()

      if (!resp.ok) {
        const readableError = getReadableErrorMessage(body, resp.status)
        throw new Error(readableError)
      }
      const timer = setTimeout(() => {
        router.push("/dashboard")
      }, 2500)
    } catch (err: any) {
      setError(err?.message ?? "Login failed")
      setLoading(false); 
    }
  }

  return (
    <>
      <section className={styles.hero}>
        <a href="#" className={styles.back} aria-label="Kembali">↩</a>
        <div className={styles.brand}>
          <Image src="/kalbe-logo-2.svg" alt="Kalbe" width={500} height={400} priority unoptimized />
        </div>
        <svg className={styles.wave} viewBox="0 0 1440 180" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <linearGradient id="lime" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#c2df63" />
              <stop offset="50%" stopColor="#a9cf3f" />
              <stop offset="100%" stopColor="#7fb029" />
            </linearGradient>
          </defs>
          <path fill="url(#lime)" d="M0,120 C220,200 420,40 720,120 C1020,200 1220,40 1440,120 L1440,180 L0,180 Z" />
        </svg>
      </section>

      <main className={styles.page}>
        <div className={styles.card}>
          <h1 className={styles.title}>LOGIN</h1>

          <form onSubmit={handleLogin}>
            <div className={styles.formGroup}>
              <label htmlFor="username">Username</label>
              <input id="username" type="text" placeholder="Masukin username anda"
                     value={username} onChange={(e) => setUsername(e.target.value)} required />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="password">Password</label>
              <input id="password" type="password" placeholder="••••••••••"
                     value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            {error && <div className={styles.error}>{error}</div>}

            <div className={styles.actions}>
              <button type="submit" className={styles.btn}>Login</button>
            </div>
          </form>

          <div className={styles.helpRow}>
            <a href="/password-reset" className={styles.link}>Lupa password?</a>
            <span>Belum punya akun? <a href="/authentication/register" className={styles.link}>Daftar</a></span>
          </div>
        </div>
      </main>

      <LoadingOverlay show={loading} />
    </>
  )
}
