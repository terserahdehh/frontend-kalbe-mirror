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
  const res = await fetch(withBase(path), {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRFToken": getCookie("csrftoken") ?? "",
      ...(opts?.headers || {}),
    },
    ...opts,
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg = (data && (data.detail || data.message)) || res.statusText;
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg));
  }
  return (data || {}) as T;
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
  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasMessages = msgs.length > 0;

  const scrollBottom = useCallback(() => {
    const el = chatRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, []);
  useEffect(scrollBottom, [msgs, scrollBottom]);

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
        setMsgs([{ id: uid(), role: "assistant", content: "Halo User ! Apakah anda punya pertanyaan?" }]);
      }

      try {
        const data = await fetchJSON<{ sessions: Session[] }>("/api/chat/sessions/");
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
    const data = await fetchJSON<{ sessions: Session[] }>("/api/chat/sessions/");
    setSessions(data.sessions || []);
    return data.sessions || [];
  }, []);

  const createSession = useCallback(async () => {
    setCreating(true);
    try {
      const s = await fetchJSON<{ id: string }>("/api/chat/sessions/", {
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

  const renameSession = useCallback(
    async (id: string, title: string) => {
      if (!title) return;
      await fetchJSON(`/api/chat/sessions/${id}/`, {
        method: "PATCH",
        body: JSON.stringify({ title }),
      });
      await refreshSessions();
    },
    [refreshSessions],
  );

  const deleteSession = useCallback(
    async (id: string) => {
      if (!confirm("Hapus chat ini?")) return;
      await fetchJSON(`/api/chat/sessions/${id}/`, { method: "DELETE" });
      if (sid === id) {
        setSid(null);
        setMsgs([]);
      }
      await refreshSessions();
    },
    [sid, refreshSessions],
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
              <div className={styles.sideTitleBox}>
                <div className={styles.sideTitle}>Kalbot</div>
                <div className={styles.sideSub}>Riwayat chat</div>
              </div>
            </div>

            <div className={styles.sideActions}>
              <button
                type="button"
                className={styles.sideBtn}
                onClick={async () => {
                  setSid(null);
                  await createSession();
                  inputRef.current?.focus();
                }}
                disabled={creating}
              >
                + Chat baru
              </button>
            </div>

            <div className={styles.sideList}>
              {sessions.map((s) => (
                <div
                  key={s.id}
                  className={`${styles.sideItem} ${sid === s.id ? styles.active : ""}`}
                  onClick={async () => {
                    setSid(s.id);
                    await loadMessages(s.id);
                  }}
                >
                  <div className={styles.sideMeta}>
                    <div className={styles.sideTitleTxt}>{s.title || "(New chat)"}</div>
                    <div className={styles.sidePrev}>{s.preview || ""}</div>
                  </div>
                  <div className={styles.sideIcons} onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title="Ganti judul"
                      onClick={() => {
                        const nv = prompt("Judul baru", s.title || "");
                        if (nv !== null) renameSession(s.id, nv.trim());
                      }}
                    >
                      ✏️
                    </button>
                    <button
                      type="button"
                      className={styles.iconBtn}
                      title="Hapus"
                      onClick={() => deleteSession(s.id)}
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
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
                {m.role === "assistant" && <div className={styles.avatar}>K</div>}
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
    </div>
  );
}
