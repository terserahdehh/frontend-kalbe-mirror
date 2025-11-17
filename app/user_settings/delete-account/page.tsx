'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from '../../../components/navbar_wave';
import styles from './page.module.css';

export default function DeleteAccount() {
  const [currentPassword, setCurrentPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'success' | 'error' | ''>('');
  const router = useRouter();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!currentPassword.trim()) {
      setMessage('Password saat ini diperlukan');
      setMessageType('error');
      return;
    }

    setIsSubmitting(true);
    setMessage('');
    setMessageType('');

    try {
      const response = await fetch('/api/user_settings/delete-account', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          current_password: currentPassword,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setMessage('Akun berhasil dihapus. Anda akan dialihkan ke halaman utama.');
        setMessageType('success');
        
        // Clear everything immediately
        localStorage.clear();
        sessionStorage.clear();
        
        // Clear all cookies
        document.cookie.split(";").forEach(function(c) { 
          document.cookie = c.replace(/^ +/, "").replace(/=.*/, "=;expires=" + new Date().toUTCString() + ";path=/"); 
        });
        
        // Redirect to landing page after 1.5 seconds
        setTimeout(() => {
          globalThis.location.href = '/';
        }, 1500);
      } else {
        setMessage(data.message || 'Gagal menghapus akun');
        setMessageType('error');
      }
    } catch (error) {
      console.error('Delete account error:', error);
      setMessage('Terjadi kesalahan. Silakan coba lagi.');
      setMessageType('error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBackToSettings = () => {
    router.push('/user_settings');
  };

  return (
    <div className={styles.page}>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.formSection}>
          <h1 className={styles.title}>Hapus Akun</h1>
          
          <div className={styles.warningBox}>
            <p className={styles.warningText}>
              ⚠️ <strong>Peringatan:</strong> Menghapus akun akan menghapus semua data Anda secara permanen. 
              Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className={styles.form}>
            <div className={styles.formGroup}>
              <label htmlFor="currentPassword">Password Akun</label>
              <input
                type="password"
                id="currentPassword"
                className={styles.input}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder="Masukkan password akun"
                disabled={isSubmitting}
              />
            </div>

            <button
              type="submit"
              className={`${styles.deleteButton} ${isSubmitting ? styles.disabled : ''}`}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Menghapus Akun...' : 'Hapus Akun'}
            </button>

            <button
              type="button"
              className={styles.backToSettingsButton}
              onClick={handleBackToSettings}
              disabled={isSubmitting}
            >
              Kembali ke Settings
            </button>

            {message && (
              <div className={`${styles.message} ${styles[messageType]}`}>
                {message}
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}