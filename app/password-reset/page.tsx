"use client";

import { useEffect, useMemo, useState } from "react";
import styles from "./page.module.css";
import { Navbar } from "@/components/navbar";

/** ========= CONFIG: Backend base URL (client-visible) =========
 * Make sure this is set in Vercel:
 *   NEXT_PUBLIC_BACKEND_URL = https://your-backend-domain-or-ip:port
 */
const DJANGO_BASE =
  process.env.NEXT_PUBLIC_BACKEND_URL ?? "http://localhost:8000";

/** Safe URL joiner to avoid "undefined/..." and double slashes */
const toURL = (path: string) => new URL(path, DJANGO_BASE).toString();

/** Fetch CSRF token (and set 'csrftoken' cookie via credentials: 'include') */
async function getCsrfToken() {
  const res = await fetch(toURL("/api/csrf/"), {
    credentials: "include",
  });
  // If backend returns JSON like { csrfToken: "..." }, read it; otherwise tolerate empty
  const data = await res.json().catch(() => ({} as any));
  return (data?.csrfToken as string | undefined) ?? undefined;
}

export default function AccountsSettingsPage() {
  // --- OTP/reset state ---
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
      // 1) Get CSRF (sets cookie)
      const csrf = await getCsrfToken();

      // 2) POST to Django (not Next.js /api)
      const res = await fetch(
        toURL("/accounts/password-reset/otp/request/"),
        {
          method: "POST",
          credentials: "include", // send csrftoken cookie back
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
      setCooldown(60); // anti-spam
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

      const res = await fetch(
        toURL("/accounts/password-reset/otp/confirm/"),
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
    <div className={styles.page}>
      {/* NAVBAR */}
      <Navbar title="Pengaturan" />

      {/* CONTENT */}
      <main className={styles.content}>
        <section className={styles.formSection}>
          <h2 className={styles.h2}>Halaman Lupa Kata Sandi</h2>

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
                  className={`${styles.btn} ${styles.inlineBtn} ${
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
                className={`${styles.btn} ${
                  !valid || busy ? styles.btnDisabled : ""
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