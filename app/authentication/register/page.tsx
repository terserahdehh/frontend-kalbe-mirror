"use client"

import { useState } from "react"
import styles from "./page.module.css"
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long"

export default function Register() {
   const [form, setForm] = useState({
     username: "",
     password: "",
     display_name: "",
     email: "",
   })

   const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
     setForm({ ...form, [e.target.name]: e.target.value })
   }

 const handleSubmit = async (e: React.FormEvent) => {
   e.preventDefault()

   try {
     const res = await fetch("http://127.0.0.1:8000/authentication/register/", {
       method: "POST",
       headers: {
         "Content-Type": "application/json",
       },
       body: JSON.stringify({
         username: form.username,
         password: form.password,
         confirm_password: form.password,
         display_name: form.display_name,
         email: form.email,
       }),
     })

     const data = await res.json()

     if (res.ok) {
       alert("Registration successful! Please log in.")
     } else {
       alert("Error: " + JSON.stringify(data))
     }
   } catch (err) {
     console.error(err)
     alert("Something went wrong. Check the console for details.")
   }
 }


  return (
    <main className={styles.page}>
      {/* Top section with logo */}
      <section className={styles.hero}>
        <img
          src="/kalbe-logo-2.svg"
          alt="Kalbe DNA logo"
          className={styles.heroLogo}
        />
        <p className={styles.heroSubtitle}>Medical Trial Scanner</p>
      </section>

      {/* Title floating on wave */}
      <h1 className={styles.registerTitle}>Daftar</h1>

      {/* Register form */}
      <form onSubmit={handleSubmit} className={styles.form}>
        <div className={styles.formGroup}>
          <label htmlFor="username">Username</label>
          <input
            type="text"
            id="username"
            name="username"
            placeholder="Isikan username"
            required
            value={form.username}
            onChange={handleChange}
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="password">Kata sandi</label>
          <input
            type="password"
            id="password"
            name="password"
            placeholder="Isikan kata sandi, minimal 8 karakter"
            required
            minLength={8}
            value={form.password}
            onChange={handleChange}
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="display_name">Display Name</label>
          <input
            type="text"
            id="display_name"
            name="display_name"
            placeholder="Isi nama tampilan"
            required
            value={form.display_name}
            onChange={handleChange}
          />
        </div>

        <div className={styles.formGroup}>
          <label htmlFor="email">Email</label>
          <input
            type="email"
            id="email"
            name="email"
            placeholder="Isi email"
            required
            value={form.email}
            onChange={handleChange}
          />
        </div>

        <button type="submit" className="actionBtn actionBtnPrimary">
          Register
        </button>
      </form>

      {/* Wave background */}
      <WaveBannerWhiteLong/>
    </main>
  )
}