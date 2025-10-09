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

  const router = useRouter()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [e.target.name]: e.target.value })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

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
        alert("Registration successful! Please log in.")
        // setForm({ username: "", password: "", display_name: "", email: "" })
        router.push("/kalbe")
      } else {
        alert("Error: " + (typeof data === "string" ? data : JSON.stringify(data)))
      }
    } catch (err) {
      console.error(err)
      alert("Something went wrong. Check the console for details.")
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <img src="/kalbe-logo-2.svg" alt="Kalbe DNA logo" className={styles.heroLogo} />
        <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
      </section>

      <h1 className={styles.registerTitle}>Daftar</h1>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* ...inputs unchanged... */}
        <div className={styles.formGroup}>
          <label htmlFor="username">Username</label>
          <input id="username" name="username" placeholder="Isikan username" value={form.username} onChange={handleChange} required />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="password">Kata sandi</label>
          <input id="password" name="password" type="password" placeholder="Isikan kata sandi (minimal 8 karakter)" minLength={8} value={form.password} onChange={handleChange} required />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="display_name">Display Name</label>
          <input id="display_name" name="display_name" placeholder="Isikan nama tampilan" value={form.display_name} onChange={handleChange} required />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" placeholder="Isikan email" value={form.email} onChange={handleChange} required />
        </div>

        <button type="submit" className="actionBtn actionBtnTertiary">Register</button>
      </form>

      <WaveBannerWhiteLong />
    </main>
  )
}
