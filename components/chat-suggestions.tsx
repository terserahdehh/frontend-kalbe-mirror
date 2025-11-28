"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import styles from "./css/chat-suggestions.module.css"

interface ChatSuggestion {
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

export default function ChatSuggestions() {
  const [suggestions, setSuggestions] = useState<ChatSuggestion[]>([])
  const [currentPage, setCurrentPage] = useState(0)
  const [isEditMode, setIsEditMode] = useState(false)
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set())
  const [editingId, setEditingId] = useState<number | null>(null)
  const [editContent, setEditContent] = useState("")
  const [isCreating, setIsCreating] = useState(false)
  const [newContent, setNewContent] = useState("")

  useEffect(() => {
    fetchSuggestions()
  }, [])

  const fetchSuggestions = async () => {
    try {
      const res = await fetch("/api/dashboard/user/chat-suggestions", {
        credentials: "include",
      })

      console.log("Suggestions response status:", res.status)

      if (!res.ok) {
        throw new Error("Failed to fetch suggestions")
      }

      const raw = await res.json()

      // Normalisasi bentuk respons jadi array
      let data: ChatSuggestion[] = []

      if (Array.isArray(raw)) {
        data = raw
      } else if (raw && Array.isArray(raw.results)) {
        data = raw.results
      } else if (raw && Array.isArray(raw.data)) {
        data = raw.data
      } else if (raw && Array.isArray(raw.suggestions)) {
        data = raw.suggestions
      } else if (raw && typeof raw === "object" && Object.keys(raw).length === 0) {
        // {} dari backend -> treat as kosong
        console.warn("Suggestions API returned empty object, treating as empty list")
      } else {
        console.warn("Unexpected suggestions response shape, treating as empty:", raw)
      }

      if (data.length === 0) {
        // kalau kosong, seed default
        await createDefaultSuggestions()
      } else {
        setSuggestions(data)
        setCurrentPage(0)
      }
    } catch (err) {
      console.error("Error fetching suggestions:", err)
      setSuggestions([])
      setCurrentPage(0)
    }
  }

  const createDefaultSuggestions = async () => {
    try {
      const created: ChatSuggestion[] = []

      for (let i = 0; i < DEFAULT_SUGGESTIONS.length; i++) {
        const res = await fetch("/api/dashboard/user/chat-suggestions", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: `Saran ${i + 1}`,
            content: DEFAULT_SUGGESTIONS[i],
          }),
        })

        if (res.ok) {
          const data: ChatSuggestion = await res.json()
          created.push(data)
        } else {
          console.warn("Failed to create default suggestion", i + 1)
        }
      }

      setSuggestions(created)
      setCurrentPage(0)
    } catch (err) {
      console.error("Error creating default suggestions:", err)
    }
  }

  // Biar nggak pernah 0, supaya currentPage nggak jadi -1
  const totalPages = Math.max(1, Math.ceil(suggestions.length / ITEMS_PER_PAGE))
  const safePage = Math.min(currentPage, totalPages - 1)
  const startIdx = safePage * ITEMS_PER_PAGE
  const currentSuggestions = suggestions.slice(startIdx, startIdx + ITEMS_PER_PAGE)

  const handlePrevPage = () => {
    setCurrentPage((prev) => Math.max(0, prev - 1))
  }

  const handleNextPage = () => {
    setCurrentPage((prev) => Math.min(totalPages - 1, prev + 1))
  }

  const handleToggleEditMode = () => {
    setIsEditMode((prev) => !prev)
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

    try {
      for (const id of selectedIds) {
        await fetch(`/api/dashboard/user/chat-suggestions/${id}`, {
          method: "DELETE",
          credentials: "include",
        })
      }
      await fetchSuggestions()
      setSelectedIds(new Set())
    } catch (err) {
      console.error("Error deleting suggestions:", err)
    }
  }

  const handleStartEdit = (id: number, content: string) => {
    setEditingId(id)
    setEditContent(content)
  }

  const handleSaveEdit = async (id: number) => {
    try {
      const suggestion = suggestions.find((s) => s.id === id)
      if (!suggestion) return

      const res = await fetch(`/api/dashboard/user/chat-suggestions/${id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: suggestion.title,
          content: editContent,
        }),
      })

      if (res.ok) {
        await fetchSuggestions()
        setEditingId(null)
        setEditContent("")
      }
    } catch (err) {
      console.error("Error updating suggestion:", err)
    }
  }

  const handleCancelEdit = () => {
    setEditingId(null)
    setEditContent("")
  }

  const handleStartCreate = () => {
    setIsCreating(true)
    setNewContent("")
  }

  const handleCreateSuggestion = async () => {
    if (!newContent.trim()) return

    try {
      const nextNum = suggestions.length + 1
      const res = await fetch("/api/dashboard/user/chat-suggestions", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: `Saran ${nextNum}`,
          content: newContent,
        }),
      })

      if (res.ok) {
        await fetchSuggestions()
        setIsCreating(false)
        setNewContent("")
      }
    } catch (err) {
      console.error("Error creating suggestion:", err)
    }
  }

  const handleCancelCreate = () => {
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

      <div className={styles.content}>
        <button
          className={styles.navButton}
          onClick={handlePrevPage}
          disabled={safePage === 0}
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
                  <button
                    className={styles.saveButton}
                    onClick={handleCreateSuggestion}
                  >
                    Simpan
                  </button>
                  <button
                    className={styles.cancelButton}
                    onClick={handleCancelCreate}
                  >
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
          disabled={safePage === totalPages - 1}
        >
          <Image src="/Icon_Arrow Right.svg" alt="Next" width={24} height={24} />
        </button>
      </div>

      <div className={styles.pagination}>
        {Array.from({ length: totalPages }).map((_, idx) => (
          <button
            key={idx}
            className={`${styles.dot} ${idx === safePage ? styles.dotActive : ""}`}
            onClick={() => setCurrentPage(idx)}
          />
        ))}
      </div>
    </div>
  )
}
