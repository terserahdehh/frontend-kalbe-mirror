"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Navbar } from "@/components/navbar_wave";
import styles from "./page.module.css";

type Notification = {
  id: number;
  title: string;
  message: string;
  type: string;
  type_display: string;
  created_at: string;
  is_read: boolean;
  job_id: string | null;
  data: any;
};

type Pagination = {
  current_page: number;
  total_pages: number;
  has_next: boolean;
  has_previous: boolean;
  total_count: number;
};

type ApiResponse = {
  notifications: Notification[];
  pagination: Pagination;
};

/* ------------------------------
   Helper: extract meaningful error message from Response
   (tries JSON fields, arrays, plain text, then HTTP status)
------------------------------ */
async function getErrorMessageFromResponse(res: Response): Promise<string> {
  // Try JSON first
  try {
    const cloned = res.clone();
    const data = await cloned.json();
    if (typeof data === "string" && data.trim() !== "") {
      return data;
    }
    if (data && typeof data === "object") {
      if (typeof data.error === "string" && data.error.trim() !== "") return data.error;
      if (typeof data.message === "string" && data.message.trim() !== "") return data.message;
      if (typeof data.detail === "string" && data.detail.trim() !== "") return data.detail;
      if (Array.isArray(data.errors) && data.errors.length > 0) {
        const joined = data.errors.filter(Boolean).map((e: any) => String(e)).join("; ");
        if (joined) return joined;
      }
      // If object has other content, stringify small representation
      const maybe = JSON.stringify(data);
      if (maybe && maybe !== "{}") return maybe;
    }
  } catch (e) {
    // ignore JSON parse errors
  }

  // Try plain text
  try {
    const cloned = res.clone();
    const text = await cloned.text();
    if (text && text.trim() !== "") return text.trim();
  } catch (e) {
    // ignore
  }

  // Fallback
  return `HTTP ${res.status}: ${res.statusText}`;
}

/* ------------------------------
   Component
------------------------------ */
export default function NotificationsPage() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);

  const loadNotifications = useCallback(async (page: number = 1) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/notifications/list?page=${page}`);
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res);
        throw new Error(errorMessage);
      }
      const data: ApiResponse = await res.json();
      setNotifications(data.notifications);
      setPagination(data.pagination);
      setCurrentPage(page);
    } catch (err: any) {
      setError(err instanceof Error ? err.message : String(err) || "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const markAsRead = useCallback(async (id: number) => {
    try {
      const res = await fetch(`/api/notifications/mark-read?id=${id}`, { method: "POST" });
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res);
        throw new Error(errorMessage);
      }
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, is_read: true } : n))
      );
    } catch (err: any) {
      alert(`Failed to mark as read: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      const res = await fetch("/api/notifications/mark-all-read", { method: "POST" });
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res);
        throw new Error(errorMessage);
      }
      setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    } catch (err: any) {
      alert(`Failed to mark all as read: ${err instanceof Error ? err.message : String(err)}`);
    }
  }, []);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleString("id-ID", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div>
        <Navbar />
        <div className={styles.container}>
          <h1>Notifikasi</h1>
          <div>Loading...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div>
        <Navbar />
        <div className={styles.container}>
          <h1>Notifikasi</h1>
          <div className={styles.error}>{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.header}>
          <h1>Notifikasi</h1>
          {notifications.some((n) => !n.is_read) && (
            <button onClick={markAllAsRead} className={styles.markAllBtn}>
              Tandai Semua Dibaca
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className={styles.empty}>Tidak ada notifikasi</div>
        ) : (
          <>
            {pagination && pagination.total_pages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() => loadNotifications(currentPage - 1)}
                  disabled={!pagination.has_previous}
                  className={styles.pageBtn}
                >
                  Sebelumnya
                </button>
                <span>
                  Halaman {pagination.current_page} dari {pagination.total_pages}
                </span>
                <button
                  onClick={() => loadNotifications(currentPage + 1)}
                  disabled={!pagination.has_next}
                  className={styles.pageBtn}
                >
                  Selanjutnya
                </button>
              </div>
            )}

            <div className={styles.notificationsList}>
              {notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`${styles.notificationItem} ${
                    notification.is_read ? styles.read : styles.unread
                  }`}
                >
                  <div className={styles.notificationHeader}>
                    <h3 className={styles.title}>{notification.title}</h3>
                    <span className={styles.type}>{notification.type_display}</span>
                  </div>
                  <p className={styles.message}>{notification.message}</p>
                  <div className={styles.meta}>
                    <span className={styles.date}>{formatDate(notification.created_at)}</span>
                    {!notification.is_read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className={styles.markReadBtn}
                      >
                        Tandai Dibaca
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {pagination && pagination.total_pages > 1 && (
              <div className={styles.pagination}>
                <button
                  onClick={() => loadNotifications(currentPage - 1)}
                  disabled={!pagination.has_previous}
                  className={styles.pageBtn}
                >
                  Sebelumnya
                </button>
                <span>
                  Halaman {pagination.current_page} dari {pagination.total_pages}
                </span>
                <button
                  onClick={() => loadNotifications(currentPage + 1)}
                  disabled={!pagination.has_next}
                  className={styles.pageBtn}
                >
                  Selanjutnya
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
