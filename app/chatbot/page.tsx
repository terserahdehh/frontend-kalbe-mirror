"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import styles from "./page.module.css";
import { Navbar } from "@/components/navbar_wave";
import { FeatureTracker } from "@/components/feature-tracker";

/** ========= Types ========= */
type Session = { id: string; title?: string; preview?: string };
type ApiMessage = { role: "user" | "assistant"; content: string };
type Message = { id: string; role: "user" | "assistant"; content: string; typing?: boolean };

/** ========= Base URL (lokal & deployment) =========
 *  1) Coba baca dari ENV (Vercel/Prod/Preview)
 *  2) Kalau dev & ENV belum ada -> default ke http://localhost:8000
 *  3) Kalau prod & ENV kosong -> same-origin (string kosong)
 */
const DJANGO_BASE =
  (typeof process !== "undefined" && process.env.NEXT_PUBLIC_DJANGO_BASE) ||
  (process.env.NODE_ENV === "development" ? "http://localhost:8000" : "");

/** ========= Small utilities ========= */
function withBase(path: string) {
  if (!DJANGO_BASE) return path; // same-origin
  return path.startsWith("http") ? path : `${DJANGO_BASE}${path}`;
}

function getCookie(name: string) {
  if (typeof document === "undefined") return undefined;
  return document.cookie.split("; ").find((r) => r.startsWith(name + "="))?.split("=")[1];
}

async function fetchJSON<T>(path: string, opts?: RequestInit): Promise<T> {
const res = await fetch(path, opts);
  if (!res.ok) {
    throw new Error(`Request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}

function stripMarkdown(text: string) {
  return (text ?? "")
    .replace(/\*\*(.*?)\*\*/g, "$1")
    .replace(/__(.*?)__/g, "$1")
    .replace(/(?<!\\)\*(.*?)\*/g, "$1")
    .replace(/_(.*?)_/g, "$1");
}

function uid() {
  return `id_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function translateTitle(title: string | undefined): string {
  if (!title) return "Chat Baru";
  // Translate common English patterns to Indonesian
  const lowerTitle = title.toLowerCase();
  if (lowerTitle === "(new chat)" || lowerTitle === "new chat") return "Chat Baru";
  return title;
}

/** ========= Component ========= */
function MarkdownMessage({ content }: { content: string }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        p: ({ node, ...props }) => <p className={styles.markdownP} {...props} />,
        table: ({ node, ...props }) => (
          <div className={styles.markdownTableWrap}>
            <table {...props} className={styles.markdownTable} />
          </div>
        ),
        thead: ({ node, ...props }) => <thead {...props} />,
        tbody: ({ node, ...props }) => <tbody {...props} />,
        tr: ({ node, ...props }) => <tr {...props} />,
        th: ({ node, ...props }) => (
          <th {...props} className={styles.markdownTh} />
        ),
        td: ({ node, ...props }) => (
          <td {...props} className={styles.markdownTd} />
        ),
      }}
    >
      {content}
    </ReactMarkdown>
  );
}
export default function ChatbotPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [sessions, setSessions] = useState<Session[]>([]);
  const [sid, setSid] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [msgs, setMsgs] = useState<Message[]>([]);
  const [q, setQ] = useState("");
  const [menuOpen, setMenuOpen] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<{ id: string; title: string } | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const editInputRef = useRef<HTMLInputElement>(null);

  const hasMessages = msgs.length > 0;

  const scrollBottom = useCallback(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  useEffect(scrollBottom, [msgs, scrollBottom]);

  // Close menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuOpen) {
        const target = e.target as HTMLElement;
        if (!target.closest(`.${styles.menuContainer}`)) {
          setMenuOpen(null);
        }
      }
    };
    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [menuOpen]);

  /** Boot: greet + preload sessions + CSRF if needed */
  useEffect(() => {
    let cancelled = false;

    async function boot() {
      if (!getCookie("csrftoken")) {
        try {
          await fetch(withBase("/api/csrf/"), { credentials: "include" });
        } catch {}
      }

      if (!cancelled) {
        setMsgs([{ id: uid(), role: "assistant", content: "Halo! 👋 Aku asisten yang fokus pada data klinis.\nSilakan tanyakan hal yang berkaitan dengan uji klinis\natau dataset pasien." }]);
      }

      try {
        const data = await fetchJSON<{ sessions: Session[] }>("/api/chat/sessions");
        if (!cancelled) {
          setSessions(data.sessions || []);
          if ((data.sessions || []).length && !sid) {
            setSid(data.sessions[0].id);
            await loadMessages(data.sessions[0].id);
          }
        }
      } catch {
        // biarkan UI tetap hidup meski gagal boot
      }
    }

    boot();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** API wrappers */
  const refreshSessions = useCallback(async () => {
    const data = await fetchJSON<{ sessions: Session[] }>("/api/chat/sessions");
    setSessions(data.sessions || []);
    return data.sessions || [];
  }, []);

  const createSession = useCallback(async () => {
    setCreating(true);
    try {
      const s = await fetchJSON<{ id: string }>("/api/chat/sessions", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setSid(s.id);
      setMsgs([]);
      await refreshSessions();
    } finally {
      setCreating(false);
    }
  }, [refreshSessions]);

  const startEditing = useCallback((id: string, currentTitle: string) => {
    setEditingId(id);
    setEditingTitle(currentTitle || "Chat Baru");
    setMenuOpen(null);
  }, []);

  const saveRename = useCallback(
    async (id: string) => {
      const trimmedTitle = editingTitle.trim();
      if (!trimmedTitle || trimmedTitle === translateTitle(sessions.find(s => s.id === id)?.title)) {
        setEditingId(null);
        return;
      }
      await fetchJSON(`/api/chat/sessions/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ title: trimmedTitle }),
      });
      // Update local state instead of re-fetching to keep order
      setSessions(prevSessions =>
        prevSessions.map(s =>
          s.id === id ? { ...s, title: trimmedTitle } : s
        )
      );
      setEditingId(null);
    },
    [editingTitle, sessions],
  );

  const cancelEditing = useCallback(() => {
    setEditingId(null);
    setEditingTitle("");
  }, []);

  const confirmDelete = useCallback((id: string, title: string) => {
    setDeleteConfirm({ id, title });
    setMenuOpen(null);
  }, []);

  const deleteSession = useCallback(
    async () => {
      if (!deleteConfirm) return;
      await fetchJSON(`/api/chat/sessions/${deleteConfirm.id}/`, { method: "DELETE" });
      if (sid === deleteConfirm.id) {
        setSid(null);
        setMsgs([]);
      }
      await refreshSessions();
      setDeleteConfirm(null);
    },
    [deleteConfirm, sid, refreshSessions],
  );

  const loadMessages = useCallback(
    async (sessionId?: string) => {
      const id = sessionId ?? sid;
      if (!id) return;
      setMsgs([]);
      const data = await fetchJSON<{ messages: ApiMessage[] }>(`/api/chat/sessions/${id}/messages/list/`);
      const mapped: Message[] = (data.messages || []).map((m) => ({
        id: uid(),
        role: m.role,
        content: m.content || "",
      }));
      setMsgs(mapped);
    },
    [sid],
  );

  const ensureSession = useCallback(async (): Promise<string> => {
    if (sid) return sid;
    if (creating) {
      await new Promise((r) => setTimeout(r, 150));
      return sid || (await ensureSession());
    }
    setCreating(true);
    try {
      const s = await fetchJSON<{ id: string }>("/api/chat/sessions/", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setSid(s.id);
      return s.id;
    } finally {
      setCreating(false);
    }
  }, [sid, creating]);

  /** Typewriter for answers */
  const typeTypewriter = useCallback((fullText: string) => {
    const id = uid();
    setMsgs((prev) => [...prev, { id, role: "assistant", content: "", typing: true }]);

    let i = 0;
    const step = () => {
      i += 2; // chars per tick, tweak if you like
      setMsgs((prev) =>
        prev.map((m) =>
          m.id === id
            ? { ...m, content: fullText.slice(0, i), typing: i < fullText.length }
            : m,
        ),
      );
      if (i < fullText.length) window.setTimeout(step, 16);
    };

    window.setTimeout(step, 16);
  }, []);


  /** Submit */
  const onSubmit = useCallback(
    async (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const question = q.trim();
      if (!question) return;

      setMsgs((prev) => [...prev, { id: uid(), role: "user", content: question }]);
      setQ("");

      const thinkingId = uid();
      setMsgs((prev) => [...prev, { id: thinkingId, role: "assistant", content: "", typing: true }]);

      try {
        const id = await ensureSession();
        const res = await fetch(withBase(`/api/chat/sessions/${id}/ask/`), {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": getCookie("csrftoken") ?? "",
          },
          body: JSON.stringify({ q: question }),
        });
        const data = await res.json();
        const answer: string =
          data?.answer ?? data?.message ?? data?.text ?? "Maaf, bisa ulangi pertanyaannya?";

        // remove thinking
        setMsgs((prev) => prev.filter((m) => m.id !== thinkingId));
        // animate answer
        typeTypewriter(answer);
        refreshSessions();
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setMsgs((prev) =>
          prev.map((m) => (m.id === thinkingId ? { ...m, typing: false, content: `[error] ${msg}` } : m)),
        );
      } finally {
        inputRef.current?.focus();
      }
    },
    [q, ensureSession, typeTypewriter, refreshSessions],
  );

  /** Render */
  const headerTitle = useMemo(() => "K-SCAN", []);

  return (
    <div className={`${styles.vars} ${styles.body}`}>
      <FeatureTracker />
      
      {/* Header */}
      <div>
        <Navbar />
      </div>

      {/* Layout */}
      <main className={`${styles.wrap} ${collapsed ? styles.collapsed : ""}`}>
        {/* Sidebar */}
        {!collapsed && (
          <aside className={styles.side} aria-label="Riwayat percakapan">
            <div className={styles.sideHead}>
              <button
                type="button"
                className={styles.newChatBtn}
                onClick={async () => {
                  setSid(null);
                  await createSession();
                  inputRef.current?.focus();
                }}
                disabled={creating}
              >
                <span className={styles.plusIcon}>+</span>
                Tambah Chat Baru
              </button>
            </div>

            <div className={styles.sideTitle}>Riwayat Chat</div>

            <div className={styles.sideList}>
              {sessions.length === 0 ? (
                <div className={styles.emptyList}></div>
              ) : (
                sessions.map((s) => (
                  <div
                    key={s.id}
                    className={`${styles.sideItem} ${sid === s.id ? styles.active : ""}`}
                  >
                    <div 
                      className={styles.sideItemContent}
                      onClick={async () => {
                        if (editingId === s.id) return;
                        setSid(s.id);
                        await loadMessages(s.id);
                      }}
                    >
                      {editingId === s.id ? (
                        <input
                          ref={editInputRef}
                          type="text"
                          className={styles.editInput}
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onBlur={() => saveRename(s.id)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              saveRename(s.id);
                            } else if (e.key === 'Escape') {
                              cancelEditing();
                            }
                          }}
                          autoFocus
                          onClick={(e) => e.stopPropagation()}
                        />
                      ) : (
                        <>
                          <div className={styles.sideTitleTxt}>{translateTitle(s.title)}</div>
                          {s.preview && <div className={styles.sidePrev}>{s.preview}</div>}
                        </>
                      )}
                    </div>
                    <div className={styles.menuContainer}>
                      <button
                        type="button"
                        className={styles.menuBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          setMenuOpen(menuOpen === s.id ? null : s.id);
                        }}
                      >
                        ⋯
                      </button>
                      {menuOpen === s.id && (
                        <div className={styles.menuPopup}>
                          <button
                            type="button"
                            className={styles.menuItem}
                            onClick={(e) => {
                              e.stopPropagation();
                              startEditing(s.id, s.title || "");
                            }}
                          >
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                            </svg>
                            Ubah Nama
                          </button>
                          <button
                            type="button"
                            className={`${styles.menuItem} ${styles.deleteItem}`}
                            onClick={(e) => {
                              e.stopPropagation();
                              confirmDelete(s.id, s.title || "Chat Baru");
                            }}
                          >
                            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6" />
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                            Hapus
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </aside>
        )}

        {/* Chat panel */}
        <section className={styles.chat} aria-live="polite" ref={chatRef}>
          {!hasMessages ? (
            <div className={styles.empty}>
              <div>Silahkan input pertanyaan anda !</div>
              <div className={styles.emoji}>☺️</div>
            </div>
          ) : (
            msgs.map((m) => (
              <div key={m.id} className={`${styles.msgRow} ${m.role === "user" ? styles.user : ""}`}>
                <div className={`${styles.bubble} ${m.role === "user" ? styles.bUser : styles.bBot}`}>
                  {m.typing ? (
                    <span className={styles.typing} aria-label="Kalbot sedang mengetik">
                      <span className={styles.dot} />
                      <span className={styles.dot} />
                      <span className={styles.dot} />
                    </span>
                  ) : m.role === "assistant" ? (
                    <MarkdownMessage content={m.content} />
                  ) : (
                    m.content
                  )}
                </div>
              </div>
            ))
          )}
        </section>
      </main>

      {/* Composer */}
      <div className={styles.composerWrap}>
        <form className={styles.composer} autoComplete="off" onSubmit={onSubmit}>
          <input
            ref={inputRef}
            type="text"
            placeholder="Chat dengan Kalbot"
            aria-label="Ketik pesan"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
          <button
            type="submit"
            className={styles.send}
            title="Kirim"
            aria-label="Kirim"
            disabled={!q.trim()}
          >
            <svg
              viewBox="0 0 24 24"
              width="20"
              height="20"
              fill="none"
              stroke="white"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M5 12l7-7 7 7" />
              <path d="M12 19V5" />
            </svg>
          </button>
        </form>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className={styles.modalOverlay} onClick={() => setDeleteConfirm(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h3 className={styles.modalTitle}>Hapus chat?</h3>
            <p className={styles.modalText}>
              Ini akan menghapus <strong>{translateTitle(deleteConfirm.title)}</strong>.
            </p>
            <div className={styles.modalButtons}>
              <button 
                className={styles.modalCancel}
                onClick={() => setDeleteConfirm(null)}
              >
                Batal
              </button>
              <button 
                className={styles.modalDelete}
                onClick={deleteSession}
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}