"use client"

import { useState, useEffect, Suspense } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import styles from "./page.module.css"
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long"

function VerifyOTPContent() {
  const [otpCode, setOtpCode] = useState("")
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const username = searchParams.get('username')
  const email = searchParams.get('email')

  useEffect(() => {
    // Redirect to register if no username provided
    if (!username || !email) {
      router.push("/authentication/register")
    }
  }, [username, email, router])

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")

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
        setMessage("Email verified successfully! Redirecting to login...")
        setTimeout(() => {
          router.push("/authentication/login")
        }, 2000)
      } else {
        const errorMsg = typeof data === "string" ? data : (data.error || JSON.stringify(data))
        setMessage("Error: " + errorMsg)
      }
    } catch (err) {
      console.error(err)
      setMessage("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const handleResendOtp = async () => {
    setLoading(true)
    setMessage("")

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
        setMessage("New OTP code sent to your email!")
        setOtpCode("") // Clear the input
      } else {
        const errorMsg = typeof data === "string" ? data : (data.error || JSON.stringify(data))
        setMessage("Error: " + errorMsg)
      }
    } catch (err) {
      console.error(err)
      setMessage("Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (!username || !email) {
    return null // Will redirect in useEffect
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <img src="/kalbe-logo-2.svg" alt="Kalbe DNA logo" className={styles.heroLogo} />
        <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
      </section>

      {message && (
        <div className={styles.message} style={{ 
          padding: "10px", 
          marginBottom: "20px", 
          backgroundColor: message.includes("Error") ? "#ffe6e6" : "#e6ffe6",
          border: `1px solid ${message.includes("Error") ? "#ff9999" : "#99ff99"}`,
          borderRadius: "5px",
          textAlign: "center",
          fontWeight: "500"
        }}>
          {message}
        </div>
      )}

      <div className={styles.otpInfo}>
        <p>Kode OTP telah dikirim ke email:</p>
        <p><strong>{email}</strong></p>
        <p>Masukkan kode 6 digit yang Anda terima:</p>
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
            onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            maxLength={6}
            required 
            disabled={loading}
            className={styles.otpInput}
          />
        </div>

        <button 
          type="submit" 
          className="actionBtn actionBtnTertiary"
          disabled={loading || otpCode.length !== 6}
        >
          {loading ? "Verifying..." : "Verify OTP"}
        </button>

        <button 
          type="button" 
          onClick={handleResendOtp}
          className={`actionBtn ${styles.resendButton}`}
          disabled={loading}
          style={{ 
            marginTop: "10px",
            backgroundColor: "#000000",
            color: "#ffffff",
            border: "1px solid #000000"
          }}
        >
          {loading ? "Sending..." : "Resend OTP"}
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
          Back to Registration
        </button>
      </form>

      <WaveBannerWhiteLong />
    </main>
  )
}

export default function VerifyOTP() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <VerifyOTPContent />
    </Suspense>
  )
}