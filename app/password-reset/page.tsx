"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long";

export default function PasswordResetPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMsg, setOtpMsg] = useState<string | null>(null);
  const [otpErr, setOtpErr] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  const DEFAULT_HELP =
    "Minimal 8 karakter. Gunakan kombinasi huruf & angka untuk keamanan yang lebih baik.";
  const [help, setHelp] = useState(DEFAULT_HELP);

  const [busy, setBusy] = useState(false);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  const tips = [
    "Gunakan frasa lucu yang hanya kamu yang paham, lalu tambahkan angka penting.",
    "Campurkan huruf besar, kecil, angka, dan simbol seperti smoothie keamanan.",
    "Password berbeda untuk tiap layanan bikin hidupmu lebih aman.",
    "Jangan lupa mengganti password minimal setiap 3-6 bulan untuk menjaga akun tetap aman.",
  ];

  const securityTip = useMemo(
    () => tips[Math.floor(Math.random() * tips.length)],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  // cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  // live help text
  useEffect(() => {
    if (!newPass && !confirmPass) {
      setHelp(DEFAULT_HELP);
      return;
    }
    const okLen = newPass.length >= 8;
    const match = newPass === confirmPass;
    if (!okLen) setHelp("Password minimal 8 karakter.");
    else if (!match) setHelp("Konfirmasi password tidak cocok.");
    else setHelp("");
  }, [newPass, confirmPass]);

  const valid = useMemo(() => {
    const okLen = newPass.length >= 8;
    const match = newPass === confirmPass;
    return Boolean(email && otp && okLen && match);
  }, [email, otp, newPass, confirmPass]);

  async function requestOtp() {
    if (!email) {
      setOtpErr("Email wajib diisi.");
      return;
    }
    setOtpBusy(true);
    setOtpMsg(null);
    setOtpErr(null);
    try {
      const res = await fetch("/password-reset/otp/request", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email }),
      });

      if (!res.ok) throw new Error("Gagal mengirim OTP.");

      setOtpMsg(
        "Jika email terdaftar, kode OTP telah dikirim (berlaku 10 menit)."
      );
      setCooldown(60);
    } catch (e: any) {
      setOtpErr(e.message || "Terjadi kesalahan saat mengirim OTP.");
    } finally {
      setOtpBusy(false);
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setOkMsg(null);
    setErrMsg(null);

    try {
      const res = await fetch("/password-reset/otp/confirm", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, otp, password: newPass }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Gagal mengubah password.");

      setOkMsg("Password berhasil diubah. Mengarahkan ke halaman login...");

      setTimeout(() => {
        router.push(data?.redirect || "/authentication/login");
      }, 1200);
    } catch (err: any) {
      setErrMsg(err?.message || "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      {/* 🔙 BACK BUTTON (bulat) */}
      <button
        onClick={() => router.push("/authentication/login")}
        className={styles.backBtn}
        aria-label="Kembali ke Login"
        title="Kembali"
      >
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M15 6l-6 6 6 6"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {/* HERO */}
      <section className={styles.hero}>
        <Image
          src="/kalbe-logo-2.svg"
          alt="Kalbe DNA logo"
          className={styles.heroLogo}
          width={200}
          height={100}
          priority
        />
        <p className={styles.heroSubtitle}>Halaman Lupa Kata Sandi</p>
      </section>

      {/* WAVES */}
      <div className={styles.waveContainer}>
        <WaveBannerWhiteLong />
      </div>

      {/* Page-level toasts */}
      {errMsg && (
        <div className={styles.messageContainer}>
          <div className={styles.errorMessage}>{errMsg}</div>
        </div>
      )}
      {okMsg && (
        <div className={styles.messageContainer}>
          <div className={styles.successMessage}>{okMsg}</div>
        </div>
      )}

      {/* MAIN FORM */}
      <form onSubmit={onSubmit} noValidate className={styles.form}>
        {/* Email + Kirim OTP */}
        <div className={styles.formGroup}>
          <label htmlFor="email">Email</label>
          <div className={styles.row}>
            <input
              id="email"
              type="email"
              className={`${styles.input} ${styles.emailInput}`}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={requestOtp}
              disabled={!email || otpBusy || cooldown > 0}
              className={`${styles.resetBtn} ${
                !email || otpBusy || cooldown > 0 ? styles.btnDisabled : ""
              }`}
            >
              {otpBusy
                ? "Mengirim…"
                : cooldown > 0
                ? `Kirim ulang (${cooldown}s)`
                : "Kirim OTP"}
            </button>
          </div>
          {otpMsg && <p className={styles.ok}>{otpMsg}</p>}
          {otpErr && <p className={styles.err}>{otpErr}</p>}
        </div>

        {/* OTP */}
        <div className={styles.formGroup}>
          <label htmlFor="otp">OTP</label>
          <input
            id="otp"
            inputMode="numeric"
            autoComplete="one-time-code"
            value={otp}
            onChange={(e) => setOtp(e.target.value.trim())}
            required
            placeholder="Masukkan kode 6 digit"
            className={styles.input}
          />
        </div>

        {/* Password baru */}
        <div className={styles.formGroup}>
          <label htmlFor="newPass">Password Baru</label>
          <input
            id="newPass"
            name="newPass"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        {/* Konfirmasi */}
        <div className={styles.formGroup}>
          <label htmlFor="confirmPass">Konfirmasi Password Baru</label>
          <input
            id="confirmPass"
            name="confirmPass"
            type="password"
            autoComplete="new-password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        {/* Help */}
        <div className={styles.help} aria-live="polite" role="status">
          {help}
        </div>

        <div className={styles.tipCard}>
          <span className={styles.tipEmoji}>💡</span>
          <div>
            <p className={styles.tipTitle}>Security tip of the day</p>
            <p className={styles.tipText}>{securityTip}</p>
          </div>
        </div>

        {/* Submit */}
        <div className={styles.actions}>
          <button
            type="submit"
            disabled={!valid || busy}
            className={`${styles.resetBtn} ${
              !valid || busy ? styles.btnDisabled : ""
            }`}
          >
            {busy ? "Menyimpan…" : "Ubah Password"}
          </button>
        </div>

        {okMsg && <p className={styles.ok}>{okMsg}</p>}
        {errMsg && <p className={styles.err}>{errMsg}</p>}
      </form>
    </div>
  );
}