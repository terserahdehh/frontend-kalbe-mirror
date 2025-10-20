"use client";

import styles from "./page.module.css";
import { WaveBannerWhiteLong } from "@/components/wave-banner-white-long";
import { useEffect, useMemo, useState } from "react";

const DJANGO_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

const toURL = (path: string) => new URL(path, DJANGO_BASE).toString();

async function getCsrfToken() {
  const res = await fetch(toURL("/api/csrf/"), { credentials: "include" });
  const data = await res.json().catch(() => ({} as any));
  return data?.csrfToken ?? undefined;
}

export default function PasswordReset() {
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

  // Countdown timer for resend OTP
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  // Password validation helper text
  useEffect(() => {
    if (!newPass && !confirmPass) {
      setHelp(DEFAULT_HELP);
      return;
    }
    const okLen = newPass.length >= 8;
    const match = newPass && newPass === confirmPass;
    if (!okLen) setHelp("Password minimal 8 karakter.");
    else if (!match) setHelp("Konfirmasi password tidak cocok.");
    else setHelp("");
  }, [newPass, confirmPass]);

  const valid = useMemo(() => {
    const okLen = newPass.length >= 8;
    const match = newPass && newPass === confirmPass;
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
      const csrf = await getCsrfToken();
      const res = await fetch(
        toURL("/accounts/password-reset/otp/request/"),
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrf ?? "",
          },
          body: JSON.stringify({ email }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({} as any));
        throw new Error(err?.error || "Gagal mengirim OTP.");
      }

      setOtpMsg(
        "Jika email terdaftar, kode OTP telah dikirim (berlaku 10 menit)."
      );
      setCooldown(60);
    } catch (e: any) {
      setOtpErr(e?.message || "Terjadi kesalahan saat mengirim OTP.");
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
      const csrf = await getCsrfToken();
      const res = await fetch(toURL("/accounts/password-reset/otp/confirm/"), {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRFToken": csrf ?? "",
        },
        body: JSON.stringify({ email, otp, password: newPass }),
      });

      const data = await res.json().catch(() => ({} as any));
      if (!res.ok) throw new Error(data?.error || "Gagal mengubah password.");

      setOkMsg("Password berhasil diubah.");
      setOtp("");
      setNewPass("");
      setConfirmPass("");
    } catch (err: any) {
      setErrMsg(err?.message || "Terjadi kesalahan.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <img
          src="/kalbe-logo-2.svg"
          alt="Kalbe DNA logo"
          className={styles.heroLogo}
        />
        <p className={styles.heroSubtitle}>Halaman Lupa Kata Sandi</p>
      </section>

      <WaveBannerWhiteLong
        style={
          {
            "--wave-bottom-mobile": "-8.5rem",
            "--wave-h-desktop": "auto",
            "--wave-maxh-desktop": "37rem",
            "--wave-h-mobile": "42rem",
          } as React.CSSProperties
        }
      />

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
              className={`${styles.registerButton} ${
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
          {otpMsg && <p className={styles.successMessage}>{otpMsg}</p>}
          {otpErr && <p className={styles.errorMessage}>{otpErr}</p>}
        </div>

        {/* OTP field */}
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

        {/* New password */}
        <div className={styles.formGroup}>
          <label htmlFor="newPass">Password Baru</label>
          <input
            id="newPass"
            type="password"
            minLength={8}
            value={newPass}
            onChange={(e) => setNewPass(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        {/* Confirm password */}
        <div className={styles.formGroup}>
          <label htmlFor="confirmPass">Konfirmasi Password Baru</label>
          <input
            id="confirmPass"
            type="password"
            value={confirmPass}
            onChange={(e) => setConfirmPass(e.target.value)}
            required
            className={styles.input}
          />
        </div>

        {/* Help text */}
        {help && <div className={styles.message}>{help}</div>}

        {/* Submit */}
        <button
          type="submit"
          disabled={!valid || busy}
          className={styles.registerButton}
        >
          {busy ? "Menyimpan…" : "Ubah Password"}
        </button>

        <div className={styles.authFooter}>
          Sudah punya akun?{" "}
          <a href="/authentication/login" className={styles.loginLink}>
            Login
          </a>
        </div>
      </form>
    </main>
  );
}
