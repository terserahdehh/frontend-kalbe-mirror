"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import styles from "./page.module.css"
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long"

export default function Register() {
  const [form, setForm] = useState({
    username: "",
    password: "",
    display_name: "",
    email: "",
  })

  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState("")
  const [errors, setErrors] = useState<{[key: string]: string}>({})

  const router = useRouter()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage("")
    setErrors({})

    try {
      const res = await fetch("/api/authentication/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: form.username,
          password: form.password,
          confirm_password: form.password,
          display_name: form.display_name,
          email: form.email,
        }),
      })

      const ct = res.headers.get("content-type") || ""
      const data = ct.includes("application/json") ? await res.json() : await res.text()

      if (res.ok) {
        // Redirect to OTP verification page with username and email
        router.push(`/authentication/verify-otp?username=${encodeURIComponent(form.username)}&email=${encodeURIComponent(form.email)}`)
      } else {
        // Handle different types of errors
        if (typeof data === "object" && data.errors) {
          // Field-specific errors
          setErrors(data.errors)
        } else if (typeof data === "object" && data.error) {
          // General error message
          if (data.error.includes("already exists")) {
            setMessage("❌ User already exists. Please try a different username or email.")
          } else {
            setMessage(`❌ ${data.error}`)
          }
        } else {
          // Unknown error format
          const errorMsg = typeof data === "string" ? data : JSON.stringify(data)
          setMessage(`❌ Registration failed: ${errorMsg}`)
        }
      }
    } catch (err) {
      console.error(err)
      setMessage("❌ Something went wrong. Please check your internet connection and try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className={styles.page}>
      <div className={styles.waveContainer}>
          <WaveBannerWhiteLong />

          <form onSubmit={handleRegister} className={styles.form}>
        <h1 className={styles.registerTitle}>Daftar</h1>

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
            className={errors.username ? styles.inputError : ""}
          />
          {errors.username && (
            <span className={styles.fieldError}>❌ {errors.username}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="password">Kata sandi</label>
          <input 
            id="password" 
            name="password" 
            type="password" 
            placeholder="Isikan kata sandi (minimal 8 karakter)" 
            minLength={8} 
            value={form.password} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.password ? styles.inputError : ""}
          />
          {errors.password && (
            <span className={styles.fieldError}>❌ {errors.password}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="display_name">Display Name</label>
          <input 
            id="display_name" 
            name="display_name" 
            placeholder="Isikan nama tampilan" 
            value={form.display_name} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.display_name ? styles.inputError : ""}
          />
          {errors.display_name && (
            <span className={styles.fieldError}>❌ {errors.display_name}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="email">Email</label>
          <input 
            id="email" 
            name="email" 
            type="email" 
            placeholder="Isikan email" 
            value={form.email} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.email ? styles.inputError : ""}
          />
          {errors.email && (
            <span className={styles.fieldError}>❌ {errors.email}</span>
          )}
        </div>

        <button 
          type="submit" 
          className={styles.registerButton}
          disabled={loading}
        >
          {loading ? "Registering..." : "Register"}
        </button>

        <div className={styles.authFooter}>
          Sesudah punya akun?{" "}
          <a href="/authentication/login" className={styles.loginLink}>Login</a>
        </div>
      </form>
          
      </div>
      
      <section className={styles.hero}>
        <img src="/kalbe-logo-2.svg" alt="Kalbe DNA logo" className={styles.heroLogo} />
        <p className={styles.heroSubtitle}>Selamat datang kembali</p>
        
      </section>

      {message && (
        <div className={styles.messageContainer}>
          <div className={message.includes("❌") ? styles.errorMessage : styles.successMessage}>
            {message}
          </div>
        </div>
      )}
      
      {/*
      <form onSubmit={handleRegister} className={styles.form}>
        <h1 className={styles.registerTitle}>Daftar</h1>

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
            className={errors.username ? styles.inputError : ""}
          />
          {errors.username && (
            <span className={styles.fieldError}>❌ {errors.username}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="password">Kata sandi</label>
          <input 
            id="password" 
            name="password" 
            type="password" 
            placeholder="Isikan kata sandi (minimal 8 karakter)" 
            minLength={8} 
            value={form.password} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.password ? styles.inputError : ""}
          />
          {errors.password && (
            <span className={styles.fieldError}>❌ {errors.password}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="display_name">Display Name</label>
          <input 
            id="display_name" 
            name="display_name" 
            placeholder="Isikan nama tampilan" 
            value={form.display_name} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.display_name ? styles.inputError : ""}
          />
          {errors.display_name && (
            <span className={styles.fieldError}>❌ {errors.display_name}</span>
          )}
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="email">Email</label>
          <input 
            id="email" 
            name="email" 
            type="email" 
            placeholder="Isikan email" 
            value={form.email} 
            onChange={handleChange} 
            required 
            disabled={loading}
            className={errors.email ? styles.inputError : ""}
          />
          {errors.email && (
            <span className={styles.fieldError}>❌ {errors.email}</span>
          )}
        </div>

        <button 
          type="submit" 
          className={styles.registerButton}
          disabled={loading}
        >
          {loading ? "Registering..." : "Register"}
        </button>

        <div className={styles.authFooter}>
          Sesudah punya akun?{" "}
          <a href="/authentication/login" className={styles.loginLink}>Login</a>
        </div>
      </form>
      */}

      <div className={styles.foot} />
    </div>
  )
}
