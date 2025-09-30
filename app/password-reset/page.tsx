"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";

// ====== CONFIG: base URL backend Django ======
const DJANGO_BASE = "http://localhost:8000";

// Ambil CSRF token + set cookie 'csrftoken'
async function getCsrfToken() {
  const res = await fetch(`${DJANGO_BASE}/api/csrf/`, {
    credentials: "include", // Wajib biar cookie 'csrftoken' ke-set
  });
  const data = await res.json().catch(() => ({}));
  return data?.csrfToken as string | undefined;
}

export default function AccountsSettingsPage() {
  // --- OTP reset state ---
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpMsg, setOtpMsg] = useState<string | null>(null);
  const [otpErr, setOtpErr] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0); // seconds until resend allowed

  // --- New password state ---
  const [newPass, setNewPass] = useState("");
  const [confirmPass, setConfirmPass] = useState("");

  const DEFAULT_HELP =
    "Minimal 8 karakter. Gunakan kombinasi huruf & angka untuk keamanan yang lebih baik.";
  const [help, setHelp] = useState(DEFAULT_HELP);

  // --- submit state ---
  const [busy, setBusy] = useState(false);
  const [okMsg, setOkMsg] = useState<string | null>(null);
  const [errMsg, setErrMsg] = useState<string | null>(null);

  // cooldown ticker
  useEffect(() => {
    if (cooldown <= 0) return;
    const id = setInterval(() => setCooldown((s) => (s > 0 ? s - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [cooldown]);

  // password help text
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

  // validity: need email + otp + strong+matching password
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
      // 1) ambil CSRF
      const csrf = await getCsrfToken();

      // 2) POST ke Django (bukan /api/ Next.js)
      const res = await fetch(
        `${DJANGO_BASE}/accounts/password-reset/otp/request/`,
        {
          method: "POST",
          credentials: "include", // kirim cookie csrftoken balik
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrf ?? "", // header wajib
          },
          body: JSON.stringify({ email }),
        }
      );

      if (!res.ok) throw new Error("Gagal mengirim OTP.");
      setOtpMsg(
        "Jika email terdaftar, kode OTP telah dikirim (berlaku 10 menit)."
      );
      setCooldown(60); // anti-spam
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
      const csrf = await getCsrfToken();

      const res = await fetch(
        `${DJANGO_BASE}/accounts/password-reset/otp/confirm/`,
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": csrf ?? "",
          },
          body: JSON.stringify({ email, otp, password: newPass }),
        }
      );

      const data = await res.json().catch(() => ({}));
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
    <div className={styles.page}>
      {/* NAVBAR */}
      <header className={styles.navbar}>
        <div className={styles.brand}>K-SCAN</div>
        <nav className={styles.navlinks} aria-label="Utama">
          <a className={styles.navlink} href="/#/">Home</a>
          <a className={styles.navlink} href="/#/files">Files</a>
          <a className={styles.navlink} href="/#/trials">Trials</a>
          <a className={styles.navlink} href="/#/chatbot">Chatbot</a>
          <a
            className={`${styles.navlink} ${styles.navlinkActive}`}
            href="/password-reset"
          >
            Settings
          </a>
        </nav>
        <a
          className={styles.backbtn}
          href="javascript:history.back()"
          aria-label="Kembali"
          title="Kembali"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </a>
        <div className={styles.title}>Settings</div>
      </header>

      {/* CONTENT */}
      <main className={styles.content}>
        <section className={styles.formSection}>
          <h2 className={styles.h2}>Reset Password via OTP</h2>

          <form onSubmit={onSubmit} noValidate className={styles.form}>
            {/* Email + Kirim OTP */}
            <div className={styles.field}>
              <label htmlFor="email" className={styles.label}>
                Email
              </label>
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
                  className={`${styles.btn} ${styles.inlineBtn} ${!email || otpBusy || cooldown > 0 ? styles.btnDisabled : ""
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

            {/* OTP field */}
            <div className={styles.field}>
              <label htmlFor="otp" className={styles.label}>
                OTP
              </label>
              <input
                id="otp"
                inputMode="numeric"
                autoComplete="one-time-code"
                className={`${styles.input} ${styles.codeInput}`}
                value={otp}
                onChange={(e) => setOtp(e.target.value.trim())}
                required
                placeholder="Masukkan kode 6 digit"
              />
            </div>

            {/* New password */}
            <div className={styles.field}>
              <label htmlFor="newPass" className={styles.label}>
                Password Baru
              </label>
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

            {/* Confirm */}
            <div className={styles.field}>
              <label htmlFor="confirmPass" className={styles.label}>
                Konfirmasi Password Baru
              </label>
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

            {/* help */}
            <div className={styles.help} aria-live="polite" role="status">
              {help}
            </div>

            {/* actions */}
            <div className={styles.actions}>
              <button
                type="submit"
                disabled={!valid || busy}
                className={`${styles.btn} ${!valid || busy ? styles.btnDisabled : ""
                  }`}
              >
                {busy ? "Menyimpan…" : "Ubah Password"}
              </button>
            </div>

            {okMsg && <p className={styles.ok}>{okMsg}</p>}
            {errMsg && <p className={styles.err}>{errMsg}</p>}
          </form>
        </section>
      </main>
    </div>
  );
}