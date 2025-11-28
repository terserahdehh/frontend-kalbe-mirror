"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import styles from "./css/chat-suggestions.module.css"

interface ChatSuggestions {
  id: number
  title: string
  content: string
  created_at: string
  updated_at: string
}

const DEFAULT_SUGGESTIONS = [
  "Berapa banyak pasien yang saat ini ada di dalam basis data?",
  "Tunjukkan jumlah pasien yang berusia di atas X tahun per uji klinis.",
  "Uji klinis mana yang memiliki peserta pria terbanyak?",
  "Berapa banyak pasien baru yang ditambahkan minggu ini?",
  "Berapa persentase pasien wanita yang ada dalam uji klinis?",
  "Berapa rata-rata SGOT pasien dalam [Uji X] dan [Uji Y]?",
  "Tunjukkan pasien uji klinis pada tahun 2024.",
  "Dokumen mana yang memiliki kolom data berat dan tinggi badan yang hilang?",
  "Berapa banyak dokumen yang diunggah per uji klinis?",
  "Pasien mana yang memiliki hasil prediksi rendah dan normal?",
]

const ITEMS_PER_PAGE = 6

// create lightweight local objects so UI has data immediately and won't error on empty responses
function makeLocalSuggestions(): ChatSuggestions[] {
  const now = new Date().toISOString()
  return DEFAULT_SUGGESTIONS.map((text, i) => ({
    id: 100000 + i,
    title: `Saran ${i + 1}`,
    content: text,
    created_at: now,
    updated_at: now,
  }))
}

export default function ChatSuggestions() {
  const [suggestions, setSuggestions] = useState<ChatSuggestions[]>(() => makeLocalSuggestions())
  const [currentPage, setCurrentPage] = useState(0)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editContent, setEditContent] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [newContent, setNewContent] = useState("")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchSuggestions()
  }, [])

  const fetchSuggestions = async () => {
    console.log("[ChatSuggestions] fetchSuggestions called")

    try {
      const res = await fetch("/api/dashboard/user/chat-suggestions", {
        credentials: "include",
      })

      console.log("[ChatSuggestions] /api response status:", res.status)
      console.log("[ChatSuggestions] /api response headers:", Object.fromEntries(res.headers.entries()))

      const text = await res.text()
      console.log("[ChatSuggestions] /api raw response body:", text)

      if (!res.ok) {
        console.error("[ChatSuggestions] Non-OK response from /api:", res.status)
        setError(`Frontend API error: status ${res.status}`)
        // keep existing suggestions (local defaults) so UI still works
        return
      }

      let data: unknown
      try {
        data = JSON.parse(text)
      } catch (parseErr) {
        console.error("[ChatSuggestions] Failed to parse JSON from /api:", parseErr)
        setError("Frontend JSON parse error – see console for details.")
        // fallback to local suggestions
        setSuggestions(makeLocalSuggestions())
        return
      }

      console.log(
        "[ChatSuggestions] Parsed data type:",
        Array.isArray(data) ? "array" : typeof data,
      )

      // Ensure data is array
      if (Array.isArray(data)) {
        console.log("[ChatSuggestions] data is array, length:", data.length)
        if (data.length > 0) {
          console.log(
            "[ChatSuggestions] First element keys:",
            Object.keys((data as any[])[0] ?? {}),
          )
        }

        if (data.length === 0) {
          console.log("[ChatSuggestions] Backend returned empty array – using local defaults and creating persisted defaults.")
          // populate UI immediately with local defaults to avoid empty-array errors,
          // and asynchronously create persisted defaults on the server
          const locals = makeLocalSuggestions()
          setSuggestions(locals)
          console.log("[ChatSuggestions] setSuggestions with local defaults, length:", locals.length)

          // create persisted ones but don't block rendering
          createDefaultSuggestions().catch((e) =>
            console.error("[ChatSuggestions] createDefaultSuggestions failed", e),
          )
        } else {
          const serverSuggestions = data as ChatSuggestions[]

          // extra manual suggestion appended to whatever comes from backend
          const extraSuggestion: ChatSuggestions = {
            id: 1000000, // make sure it's unique relative to backend IDs
            title: "Saran Tambahan",
            content: "Coba analisis tren pasien berdasarkan uji klinis.",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }

          const combined = [...serverSuggestions, extraSuggestion]
          console.log(
            "[ChatSuggestions] Using backend suggestions + extra, backend length:",
            serverSuggestions.length,
            "combined length:",
            combined.length,
          )

          setSuggestions(combined)
        }

        setError(null)
      } else {
        console.error("[ChatSuggestions] Expected array but got:", data)
        setError("Backend returned non-array payload (see console).")
        setSuggestions([]) // Set to empty to prevent crash
      }
    } catch (err) {
      console.error("[ChatSuggestions] Error fetching suggestions (network or frontend):", err)
      setError("Network/frontend error while fetching suggestions – using local defaults.")
      // fallback to local suggestions on error
      const locals = makeLocalSuggestions()
      setSuggestions(locals)
      console.log("[ChatSuggestions] Fallback to local suggestions, length:", locals.length)
    }
  }

  const createDefaultSuggestions = async () => {
    console.log("[ChatSuggestions] createDefaultSuggestions called")

    try {
      const created: ChatSuggestions[] = []
      for (let i = 0; i < DEFAULT_SUGGESTIONS.length; i++) {
        console.log(
          `[ChatSuggestions] Creating default suggestion ${i + 1}/${DEFAULT_SUGGESTIONS.length}`,
        )

        const res = await fetch("/api/dashboard/user/chat-suggestions", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: `Saran ${i + 1}`,
            content: DEFAULT_SUGGESTIONS[i],
          }),
        })

        console.log(
          `[ChatSuggestions] POST default suggestion ${i + 1} status:`,
          res.status,
        )

        if (res.ok) {
          const data = (await res.json()) as ChatSuggestions
          created.push(data)
        } else {
          console.warn(
            `[ChatSuggestions] Failed to create default suggestion ${i + 1}, status:`,
            res.status,
          )
        }
      }

      console.log(
        "[ChatSuggestions] Finished createDefaultSuggestions, created length:",
        created.length,
      )

      if (created.length > 0) {
        setSuggestions(created)
      }
    } catch (err) {
      console.error("[ChatSuggestions] Error creating defaults:", err)
    }
  }

  // guard so we never get 0 pages (prevents weird negative page index edge cases)
  const totalPages = Math.max(1, Math.ceil(suggestions.length / ITEMS_PER_PAGE))
  const startIdx = currentPage * ITEMS_PER_PAGE
  const currentSuggestions = suggestions.slice(startIdx, startIdx + ITEMS_PER_PAGE)

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1))
  }

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))
  }

  const handleToggleEditMode = () => {
    setIsEditMode(!isEditMode)
    setSelectedIds(new Set())
    setEditingId(null)
    setIsCreating(false)
  }

  const handleToggleSelect = (id: number) => {
    const newSet = new Set(selectedIds)
    if (newSet.has(id)) {
      newSet.delete(id)
    } else {
      newSet.add(id)
    }
    setSelectedIds(newSet)
  }

  const handleDeleteSelected = async () => {
    if (selectedIds.size === 0) return

    console.log("[ChatSuggestions] Deleting suggestions with ids:", Array.from(selectedIds))

    try {
      for (const id of selectedIds) {
        const res = await fetch(`/api/dashboard/user/chat-suggestions/${id}`, {
          method: "DELETE",
          credentials: "include",
        })
        console.log(
          `[ChatSuggestions] DELETE /api/dashboard/user/chat-suggestions/${id} status:`,
          res.status,
        )
      }
      await fetchSuggestions()
      setSelectedIds(new Set())
    } catch (err) {
      console.error("Error deleting suggestions:", err)
    }
  }

  const handleStartEdit = (id: number, content: string) => {
    console.log("[ChatSuggestions] Start edit id:", id)
    setEditingId(id)
    setEditContent(content)
  }

  const handleSaveEdit = async (id: number) => {
    try {
      const suggestion = suggestions.find((s) => s.id === id)
      if (!suggestion) {
        console.warn("[ChatSuggestions] handleSaveEdit: suggestion not found for id:", id)
        return
      }

      console.log("[ChatSuggestions] Saving edit for id:", id)

      const res = await fetch(`/api/dashboard/user/chat-suggestions/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: suggestion.title,
          content: editContent,
        }),
      })

      console.log(
        `[ChatSuggestions] PUT /api/dashboard/user/chat-suggestions/${id} status:`,
        res.status,
      )

      if (res.ok) {
        await fetchSuggestions()
        setEditingId(null)
        setEditContent("")
      } else {
        console.error("[ChatSuggestions] Save edit failed with status:", res.status)
      }
    } catch (err) {
      console.error("Error updating suggestion:", err)
    }
  }

  const handleCancelEdit = () => {
    console.log("[ChatSuggestions] Cancel edit")
    setEditingId(null)
    setEditContent("")
  }

  const handleStartCreate = () => {
    console.log("[ChatSuggestions] Start create")
    setIsCreating(true)
    setNewContent("")
  }

  const handleCreateSuggestion = async () => {
    if (!newContent.trim()) return

    try {
      const nextNum = suggestions.length + 1
      console.log("[ChatSuggestions] Creating suggestion number:", nextNum)

      const res = await fetch("/api/dashboard/user/chat-suggestions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Saran ${nextNum}`,
          content: newContent,
        }),
      })

      console.log(
        "[ChatSuggestions] POST /api/dashboard/user/chat-suggestions status:",
        res.status,
      )

      if (res.ok) {
        await fetchSuggestions()
        setIsCreating(false)
        setNewContent("")
      } else {
        console.error("[ChatSuggestions] Create suggestion failed with status:", res.status)
      }
    } catch (err) {
      console.error("Error creating suggestion:", err)
    }
  }

  const handleCancelCreate = () => {
    console.log("[ChatSuggestions] Cancel create")
    setIsCreating(false)
    setNewContent("")
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2 className={styles.title}>Saran Chat</h2>
        <div className={styles.actions}>
          {isEditMode && (
            <>
              <button className={styles.iconButton} onClick={handleStartCreate}>
                <Image src="/Icon_Add.svg" alt="Add" width={24} height={24} />
              </button>
              <button
                className={styles.iconButton}
                onClick={handleDeleteSelected}
                disabled={selectedIds.size === 0}
              >
                <Image src="/Icon_Trash.svg" alt="Delete" width={24} height={24} />
              </button>
            </>
          )}
          <button className={styles.iconButton} onClick={handleToggleEditMode}>
            <Image src="/Icon_Edit_D.svg" alt="Edit" width={24} height={24} />
          </button>
        </div>
      </div>

      {/* simple debug banner so you can see errors without devtools */}
      {error && (
        <div style={{ color: "red", marginBottom: 8, fontSize: 12 }}>
          [Debug] {error}
        </div>
      )}

      <div className={styles.content}>
        <button
          className={styles.navButton}
          onClick={handlePrevPage}
          disabled={currentPage === 0}
        >
          <Image src="/Icon_Arrow Left.svg" alt="Previous" width={24} height={24} />
        </button>

        <div className={styles.bubblesGrid}>
          {currentSuggestions.map((suggestion) => (
            <div key={suggestion.id} className={styles.bubbleWrapper}>
              <div
                className={`bubble ${
                  isEditMode || editingId === suggestion.id ? "bubbleEditable" : ""
                }`}
                onClick={() =>
                  isEditMode && handleStartEdit(suggestion.id, suggestion.content)
                }
              >
                {isEditMode && (
                  <Image
                    src={
                      selectedIds.has(suggestion.id)
                        ? "/Icon_File Card Select Mode Full.svg"
                        : "/Icon_File Card Select Mode Empty.svg"
                    }
                    alt="Select"
                    width={24}
                    height={24}
                    className="bubbleCheckbox"
                    onClick={(e) => {
                      e.stopPropagation()
                      handleToggleSelect(suggestion.id)
                    }}
                  />
                )}

                {editingId === suggestion.id ? (
                  <div>
                    <textarea
                      className="bubbleInput"
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && !e.shiftKey) {
                          e.preventDefault()
                          handleSaveEdit(suggestion.id)
                        }
                        if (e.key === "Escape") {
                          handleCancelEdit()
                        }
                      }}
                      autoFocus
                      onClick={(e) => e.stopPropagation()}
                    />
                    <div className={styles.editActions}>
                      <button
                        className={styles.saveButton}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleSaveEdit(suggestion.id)
                        }}
                      >
                        Simpan
                      </button>
                      <button
                        className={styles.cancelButton}
                        onClick={(e) => {
                          e.stopPropagation()
                          handleCancelEdit()
                        }}
                      >
                        Batal
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="bubbleContent">{suggestion.content}</div>
                )}
              </div>
            </div>
          ))}

          {isCreating && (
            <div className={styles.bubbleWrapper}>
              <div className="bubble bubbleEditable">
                <textarea
                  className="bubbleInput"
                  value={newContent}
                  onChange={(e) => setNewContent(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault()
                      handleCreateSuggestion()
                    }
                    if (e.key === "Escape") {
                      handleCancelCreate()
                    }
                  }}
                  placeholder="Tulis saran baru..."
                  autoFocus
                />
                <div className={styles.editActions}>
                  <button className={styles.saveButton} onClick={handleCreateSuggestion}>
                    Simpan
                  </button>
                  <button className={styles.cancelButton} onClick={handleCancelCreate}>
                    Batal
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          className={styles.navButton}
          onClick={handleNextPage}
          disabled={currentPage === totalPages - 1}
        >
          <Image src="/Icon_Arrow Right.svg" alt="Next" width={24} height={24} />
        </button>
      </div>

      <div className={styles.pagination}>
        {Array.from({ length: totalPages }).map((_, idx) => (
          <button
            key={idx}
            className={`${styles.dot} ${idx === currentPage ? styles.dotActive : ""}`}
            onClick={() => setCurrentPage(idx)}
          />
        ))}
      </div>
    </div>
  )
}
