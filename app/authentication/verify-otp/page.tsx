"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import Image from "next/image"
import styles from "./page.module.css"
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long"

function VerifyOTPContent() {
  const [otpCode, setOtpCode] = useState("")
  const [verifyLoading, setVerifyLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [isError, setIsError] = useState(false)
  const router = useRouter()
  const searchParams = useSearchParams()
  
  // Get username from URL params or sessionStorage (for login redirect)
  const urlUsername = searchParams.get('username')
  const storedUsername = globalThis.window === undefined ? null : sessionStorage.getItem('pendingUsername')
  const username = urlUsername || storedUsername
  
  const email = searchParams.get('email')

  // Function to convert technical errors to user-friendly Indonesian messages
  const getReadableErrorMessage = (errorData: any, statusCode: number): string => {
    // If it's already a plain string, check if we need to translate it
    if (typeof errorData === "string") {
      errorData = { error: errorData }
    }

    // Extract error message
    let errorMessage = ""
    if (errorData && typeof errorData === "object" && errorData.error) {
      errorMessage = errorData.error
    } else if (errorData && typeof errorData === "object") {
      errorMessage = JSON.stringify(errorData)
    } else {
      errorMessage = String(errorData)
    }

    // Convert common technical errors to user-friendly Indonesian messages
    const errorMappings: { [key: string]: string } = {
      "Invalid OTP code. Please check and try again.": "Kode OTP tidak valid. Silakan periksa dan coba lagi.",
      "Invalid OTP code": "Kode OTP tidak valid. Silakan periksa dan coba lagi.",
      "OTP code expired": "Kode OTP sudah kadaluarsa. Silakan minta kode baru.",
      "OTP code has expired": "Kode OTP sudah kadaluarsa. Silakan minta kode baru.",
      "User not found": "Pengguna tidak ditemukan. Silakan daftar terlebih dahulu.",
      "Account already verified": "Akun sudah diverifikasi. Silakan login.",
      "Too many requests": "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi.",
      "Account is locked": "Akun terkunci. Tunggu beberapa saat lalu coba lagi.",
      "Invalid username": "Username tidak valid.",
      "Email sending failed": "Gagal mengirim email. Silakan coba lagi nanti.",
      "Server error": "Terjadi kesalahan server. Silakan coba lagi nanti."
    }

    // Check if we have a mapping for this error
    if (errorMappings[errorMessage]) {
      return errorMappings[errorMessage]
    }

    // Default messages based on status code
    switch (statusCode) {
      case 400:
        return "Data yang dikirim tidak valid. Silakan periksa kembali."
      case 401:
        return "Kode OTP tidak valid atau sudah kadaluarsa."
      case 404:
        return "Pengguna tidak ditemukan. Silakan daftar terlebih dahulu."
      case 409:
        return "Akun sudah diverifikasi. Silakan login."
      case 429:
        return "Terlalu banyak percobaan dalam waktu singkat. Tunggu 1-2 menit lalu coba lagi."
      case 500:
        return "Terjadi kesalahan sistem. Silakan coba lagi nanti."
      default:
        // If no specific mapping found, return a generic Indonesian message
        return "Terjadi kesalahan. Silakan coba lagi."
    }
  }

  useEffect(() => {
    // Redirect to register if no username provided
    if (!username) {
      router.push("/authentication/register")
    }
  }, [username, router])

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setVerifyLoading(true)
    setMessage("")
    setIsError(false)

    try {
      const res = await fetch("/api/authentication/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username,
          otp_code: otpCode,
        }),
      })

      const ct = res.headers.get("content-type") || ""
      const data = ct.includes("application/json") ? await res.json() : await res.text()

      if (res.ok) {
        setMessage("Email berhasil diverifikasi! Mengarahkan ke halaman login...")
        setIsError(false)
        // Clear the stored username from sessionStorage
        if (storedUsername) {
          sessionStorage.removeItem('pendingUsername')
        }
        setTimeout(() => {
          router.push("/authentication/login")
        }, 2000)
      } else {
        const readableError = getReadableErrorMessage(data, res.status)
        setMessage(readableError)
        setIsError(true)
      }
    } catch (err) {
      console.error(err)
      setMessage("Terjadi kesalahan. Silakan coba lagi.")
      setIsError(true)
    } finally {
      setVerifyLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setResendLoading(true)
    setMessage("")
    setIsError(false)

    try {
      const res = await fetch("/api/authentication/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: username,
        }),
      })

      const ct = res.headers.get("content-type") || ""
      const data = ct.includes("application/json") ? await res.json() : await res.text()

      if (res.ok) {
        setMessage("Kode OTP baru telah dikirim ke email Anda!")
        setOtpCode("") // Clear the input
        setIsError(false)
      } else {
        const readableError = getReadableErrorMessage(data, res.status)
        setMessage(readableError)
        setIsError(true)
      }
    } catch (err) {
      console.error(err)
      setMessage("Terjadi kesalahan. Silakan coba lagi.")
      setIsError(true)
    } finally {
      setResendLoading(false)
    }
  }

  if (!username) {
    return null 
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <Image src="/kalbe-logo-2.svg" alt="Kalbe DNA logo" className={styles.heroLogo} width={200} height={100} priority />
        <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
      </section>

      {message && (
        <div className={styles.message} style={{ 
          padding: "10px", 
          marginBottom: "20px", 
          backgroundColor: isError ? "#ffe6e6" : "#e6ffe6",
          border: `1px solid ${isError ? "#ff9999" : "#99ff99"}`,
          borderRadius: "5px",
          textAlign: "center",
          fontWeight: "500"
        }}>
          {message}
        </div>
      )}

      <div className={styles.otpInfo}>
        {email ? (
          <>
            <p>Kode OTP telah dikirim ke email:</p>
            <p><strong>{email}</strong></p>
            <p>Masukkan kode 6 digit yang Anda terima:</p>
          </>
        ) : (
          <>
            <p>Akun Anda belum diverifikasi.</p>
            <p>Silakan masukkan kode OTP yang telah dikirim ke email Anda saat registrasi:</p>
          </>
        )}
      </div>

      <form onSubmit={handleVerifyOtp} className={styles.form}>
        <div className={styles.formGroup}>
          <label htmlFor="otpCode">Kode OTP</label>
          <input 
            id="otpCode" 
            name="otpCode" 
            type="text" 
            placeholder="Masukkan 6 digit kode OTP" 
            value={otpCode} 
            onChange={(e) => setOtpCode(e.target.value.replaceAll(/\D/g, '').slice(0, 6))}
            maxLength={6}
            required 
            disabled={verifyLoading || resendLoading}
            className={styles.otpInput}
          />
        </div>

        <button 
          type="submit" 
          className="actionBtn actionBtnTertiary"
          disabled={verifyLoading || resendLoading || otpCode.length !== 6}
        >
          {verifyLoading ? "Memverifikasi..." : "Verifikasi OTP"}
        </button>

        <button 
          type="button" 
          onClick={handleResendOtp}
          className={`actionBtn ${styles.resendButton}`}
          disabled={verifyLoading || resendLoading}
          style={{ 
            marginTop: "10px",
            backgroundColor: "#000000",
            color: "#ffffff",
            border: "1px solid #000000"
          }}
        >
          {resendLoading ? "Mengirim..." : "Kirim Ulang OTP"}
        </button>

        <button 
          type="button" 
          onClick={() => router.push("/authentication/register")}
          className="actionBtn"
          style={{ 
            marginTop: "10px", 
            backgroundColor: "#6c757d", 
            color: "white" 
          }}
        >
          Kembali ke Registrasi
        </button>
      </form>

      <WaveBannerWhiteLong />
    </main>
  )
}

export default function VerifyOTP() {
  return (
    <Suspense fallback={<div>Memuat...</div>}>
      <VerifyOTPContent />
    </Suspense>
  )
}