"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams, usePathname, useRouter } from "next/navigation"
import Link from "next/link"
import Image from "next/image"
import { Navbar } from "@/components/navbar_wave"
import styles from "@/app/files/files.module.css"
import { SearchInput } from '@/components/search-input';

/* ------------------------------
   Interfaces
------------------------------ */
export interface FileItem {
  id: number
  file_path: string
  file_url: string
  uploaded_url: string
  filename: string
  size: number | null
  directory: string
  uploaded_at: string
}

/* ------------------------------
   Helper: extract meaningful error message from Response
   (tries JSON fields, arrays, plain text, then HTTP status)
------------------------------ */
async function getErrorMessageFromResponse(res: Response): Promise<string> {
  // Try JSON first (safely)
  try {
    const cloned = res.clone()
    const data = await cloned.json()
    if (typeof data === "string" && data.trim() !== "") {
      return data
    }
    if (data && typeof data === "object") {
      if (data.error && typeof data.error === "string") return data.error
      if (data.message && typeof data.message === "string") return data.message
      if (data.detail && typeof data.detail === "string") return data.detail
      if (Array.isArray(data.errors)) {
        const joined = data.errors.filter(Boolean).map((e: any) => String(e)).join("; ")
        if (joined) return joined
      }
      // If object has any other useful text values, try to stringify a small useful representation
      const maybe = JSON.stringify(data)
      if (maybe && maybe !== "{}") return maybe
    }
  } catch (e) {
    // ignore JSON parse errors
  }

  // Try plain text
  try {
    const cloned = res.clone()
    const text = await cloned.text()
    if (text && text.trim() !== "") return text.trim()
  } catch (e) {
    // ignore
  }

  // Fallback to HTTP status
  return `HTTP ${res.status}: ${res.statusText}`
}

/* ------------------------------
   Main Page Component
------------------------------ */
export default function FilesCatchAllPage() {
  const params = useParams()
  const path = decodeURIComponent(Array.isArray(params?.path) ? params.path.join('/') : params?.path || "")

  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string>("")

  // Selection states
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectedFiles, setSelectedFiles] = useState<number[]>([])
  const [selectedFolders, setSelectedFolders] = useState<string[]>([])
  const [targetDir, setTargetDir] = useState("")
  const [isDeleting, setIsDeleting] = useState(false)

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const res = await fetch("/api/files")
        if (!res.ok) {
          const errorMessage = await getErrorMessageFromResponse(res)
          throw new Error(errorMessage)
        }
        const data = await res.json()
        const filesData = Array.isArray(data) ? data : data.results || []
        setFiles(filesData)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal memuat berkas")
      } finally {
        setLoading(false)
      }
    }
    fetchFiles()
  }, [])

  if (loading) return <div>Memuat...</div>
  if (error) return <div>Error: {error}</div>

  const isFile = Array.isArray(files) && files.some(f => f.file_path === `datasets/csvs/${path}`)
  if (isFile) {
    const file = files.find(f => f.file_path === `datasets/csvs/${path}`)!
    return <FileView file={file} files={files} />
  }

  const contents = getDirectoryContents(files, path)
  return <DirectoryView
    contents={contents}
    currentPath={path}
    files={files}
    setFiles={setFiles}
    isSelecting={isSelecting}
    setIsSelecting={setIsSelecting}
    selectedFiles={selectedFiles}
    setSelectedFiles={setSelectedFiles}
    selectedFolders={selectedFolders}
    setSelectedFolders={setSelectedFolders}
    targetDir={targetDir}
    setTargetDir={setTargetDir}
    isDeleting={isDeleting}
    setIsDeleting={setIsDeleting}
    statusMessage={statusMessage}
    setStatusMessage={setStatusMessage}
    onMove={async (targetDirParam) => {
      const moveDir = targetDirParam || targetDir; // fallback

      // Check for duplicates before moving
      const duplicateError = checkForDuplicates(files, selectedFiles, selectedFolders, path, moveDir);
      if (duplicateError) {
        setStatusMessage(`❌ ${duplicateError}`);
        return;
      }

      try {
        setStatusMessage("⏳ Memindahkan item...");

        for (const fileId of selectedFiles) {
          const res = await fetch(`/api/files/${fileId}/move`, {
            method: 'POST',
            body: JSON.stringify({ target_dir: moveDir }),
            headers: { 'Content-Type': 'application/json' }
          });
          if (!res.ok) {
            const errorMessage = await getErrorMessageFromResponse(res)
            throw new Error(errorMessage)
          }
        }
        for (const folderName of selectedFolders) {
          const sourceDir = path ? `${path}/${folderName}` : folderName;
          const res = await fetch('/api/folders/move', {
            method: 'POST',
            body: JSON.stringify({ source_dir: sourceDir, target_dir: moveDir }),
            headers: { 'Content-Type': 'application/json' }
          });
          if (!res.ok) {
            const errorMessage = await getErrorMessageFromResponse(res)
            throw new Error(errorMessage)
          }
        }

        // Refetch files and reset selection
        const res = await fetch("/api/files");
        if (!res.ok) {
          const errorMessage = await getErrorMessageFromResponse(res)
          throw new Error(errorMessage)
        }
        const data = await res.json();
        const filesData = Array.isArray(data) ? data : data.results || [];
        setFiles(filesData);
        setIsSelecting(false);
        setSelectedFiles([]);
        setSelectedFolders([]);
        setTargetDir("");
        setStatusMessage("✅ Item berhasil dipindahkan!");

        // Clear success message after 3 seconds
        setTimeout(() => setStatusMessage(""), 3000);
      } catch (err) {
        setStatusMessage(`❌ Gagal memindahkan item: ${err instanceof Error ? err.message : 'Kesalahan tidak diketahui'}`);

        // Clear error message after 5 seconds
        setTimeout(() => setStatusMessage(""), 5000);
      }
    }}
    onDelete={async () => {
      setIsDeleting(true)
      setStatusMessage("⏳ Menghapus item...");

      let hasError = false;
      let errorMessage = "";

      // Delete selected files
      for (const fileId of selectedFiles) {
        try {
          const res = await fetch(`/api/files/${fileId}`, {
            method: 'DELETE'
          })
          if (!res.ok) {
            const errorMessage = await getErrorMessageFromResponse(res)
            throw new Error(errorMessage)
          }
        } catch (err) {
          console.error(`Failed to delete file ${fileId}:`, err)
          hasError = true;
          errorMessage = err instanceof Error ? err.message : 'Kesalahan tidak diketahui';
        }
      }
      // Delete selected folders
      for (const folderName of selectedFolders) {
        const sourceDir = path ? `${path}/${folderName}` : folderName
        try {
          const res = await fetch(`/api/folders/delete?source_dir=${encodeURIComponent(sourceDir)}`, {
            method: 'DELETE'
          })
          if (!res.ok) {
            const errorMessage = await getErrorMessageFromResponse(res)
            throw new Error(errorMessage)
          }
        } catch (err) {
          console.error(`Failed to delete folder ${folderName}:`, err)
          hasError = true;
          errorMessage = err instanceof Error ? err.message : 'Kesalahan tidak diketahui';
        }
      }
      // Refetch files
      const res = await fetch("/api/files")
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res)
        throw new Error(errorMessage)
      }
      const data = await res.json()
      const filesData = Array.isArray(data) ? data : data.results || []
      setFiles(filesData)

      // Reset states
      setIsSelecting(false)
      setSelectedFiles([])
      setSelectedFolders([])
      setTargetDir("")
      setIsDeleting(false)

      if (hasError) {
        setStatusMessage(`❌ Gagal menghapus beberapa item: ${errorMessage}`);
        setTimeout(() => setStatusMessage(""), 5000);
      } else {
        setStatusMessage("✅ Item berhasil dihapus!");
        setTimeout(() => setStatusMessage(""), 3000);
      }
    }}
  />
}

function formatLocalDate(utcString: string) {
  const date = new Date(utcString)
  const pad = (n: number) => String(n).padStart(2, "0")

  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  const day = pad(date.getDate())
  const month = pad(date.getMonth() + 1)
  const year = date.getFullYear()

  return `${hours}:${minutes} ${day}/${month}/${year}`
}

/* ------------------------------
   DirectoryView Component
------------------------------ */
function DirectoryView({
  contents,
  currentPath,
  files,
  setFiles,
  isSelecting,
  setIsSelecting,
  selectedFiles,
  setSelectedFiles,
  selectedFolders,
  setSelectedFolders,
  targetDir,
  setTargetDir,
  isDeleting,
  setIsDeleting,
  statusMessage,
  setStatusMessage,
  onMove,
  onDelete
}: {
  contents: { folders: string[], files: FileItem[] },
  currentPath: string,
  files: FileItem[],
  setFiles: (files: FileItem[]) => void,
  isSelecting: boolean,
  setIsSelecting: (value: boolean) => void,
  selectedFiles: number[],
  setSelectedFiles: React.Dispatch<React.SetStateAction<number[]>>,
  selectedFolders: string[],
  setSelectedFolders: React.Dispatch<React.SetStateAction<string[]>>,
  targetDir: string,
  setTargetDir: (value: string) => void,
  isDeleting: boolean,
  setIsDeleting: (value: boolean) => void,
  statusMessage: string,
  setStatusMessage: (value: string) => void,
  onMove: (targetDir: string) => void,
  onDelete: () => void
}) {
  const router = useRouter()
  const pathSegments = currentPath ? currentPath.split('/') : []
  const recentFiles = files.slice(0, 5)
  const selectionCount = selectedFiles.length + selectedFolders.length

  const handleRenameFile = async (fileId: number, newName: string) => {
    try {
      setStatusMessage("⏳ Mengubah nama berkas...");
      const res = await fetch(`/api/files/${fileId}/rename`, {
        method: 'POST',
        body: JSON.stringify({ new_name: newName }),
        headers: { 'Content-Type': 'application/json' }
      })
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res)
        throw new Error(errorMessage)
      }
      // Refetch files
      const res2 = await fetch("/api/files")
      if (!res2.ok) {
        const errorMessage = await getErrorMessageFromResponse(res2)
        throw new Error(errorMessage)
      }
      const data = await res2.json()
      const filesData = Array.isArray(data) ? data : data.results || []
      setFiles(filesData)
      setStatusMessage("✅ Nama berkas berhasil diubah!");
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setStatusMessage(`❌ Gagal mengubah nama berkas: ${err instanceof Error ? err.message : 'Kesalahan tidak diketahui'}`);
      setTimeout(() => setStatusMessage(""), 5000);
    }
  }

  const handleRenameFolder = async (sourceDir: string, newName: string) => {
    try {
      setStatusMessage("⏳ Mengubah nama folder...");
      const res = await fetch('/api/folders/rename', {
        method: 'POST',
        body: JSON.stringify({ source_dir: sourceDir, new_name: newName }),
        headers: { 'Content-Type': 'application/json' }
      })
      if (!res.ok) {
        const errorMessage = await getErrorMessageFromResponse(res)
        throw new Error(errorMessage)
      }
      // Refetch files
      const res2 = await fetch("/api/files")
      if (!res2.ok) {
        const errorMessage = await getErrorMessageFromResponse(res2)
        throw new Error(errorMessage)
      }
      const data = await res2.json()
      const filesData = Array.isArray(data) ? data : data.results || []
      setFiles(filesData)
      setStatusMessage("✅ Nama folder berhasil diubah!");
      setTimeout(() => setStatusMessage(""), 3000);
    } catch (err) {
      setStatusMessage(`❌ Gagal mengubah nama folder: ${err instanceof Error ? err.message : 'Kesalahan tidak diketahui'}`);
      setTimeout(() => setStatusMessage(""), 5000);
    }
  }

  if (contents.folders.length === 0 && contents.files.length === 0) {
    return (
      <div>
        <Navbar />

        {statusMessage && (
          <div className={styles.messageOverlay}>
            <div
              className={
                statusMessage.includes("❌")
                  ? styles.errorMessage
                  : statusMessage.includes("✅")
                  ? styles.successMessage
                  : styles.infoMessage
              }
            >
              {statusMessage}
            </div>
          </div>
        )}

        <div className={styles.container}>
          <div className={styles.searchWrapper}>
            <SearchInput onSearch={(query) => {
              router.push(`/search?query=${encodeURIComponent(query)}`);
            }} />
          </div>

          <div className={styles.breadcrumb}>
            <Link href="/files">Beranda</Link>
            {pathSegments.map((seg, i) => (
              <span key={i}>
                {" / "}
                <Link href={`/files/${encodeURIComponent(pathSegments.slice(0, i + 1).join("/"))}`}>{seg}</Link>
              </span>
            ))}
          </div>

          <p>Tidak ada berkas dalam direktori ini.</p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Navbar />

      {/* Status Message Overlay - positioned at the top */}
      {statusMessage && (
        <div className={styles.messageOverlay}>
          <div
            className={
              statusMessage.includes("❌")
                ? styles.errorMessage
                : statusMessage.includes("✅")
                ? styles.successMessage
                : styles.infoMessage
            }
          >
            {statusMessage}
          </div>
        </div>
      )}

      <div className={styles.container}>
        <div className={styles.searchWrapper}>
          <SearchInput onSearch={(query) => {
            router.push(`/search?query=${encodeURIComponent(query)}`);
          }} />
        </div>

        <div className={styles.breadcrumb}>
          <Link href="/files">Beranda</Link>
          {pathSegments.map((seg, i) => (
            <span key={i}>
              {" / "}
              <Link href={`/files/${encodeURIComponent(pathSegments.slice(0, i + 1).join("/"))}`}>{seg}</Link>
            </span>
          ))}
        </div>

        <div className={styles.filesLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>BERKAS TERKINI</div>
              <div className={styles.panelBody}>
                {recentFiles.length === 0 ? (
                  <div className={styles.empty}>Tidak ada berkas terkini</div>
                ) : (
                  recentFiles.map(f => {
                    const filePath = f.file_path.replace(/^datasets\/csvs\//, '')
                    return (
                      <div key={f.id} className={styles.recentItem}>
                        <Link
                          href={`/files/${encodeURIComponent(filePath)}`}
                          className={styles.recentLink}
                        >
                          <Image src="/File.svg" alt="file" width={20} height={20} className={styles.icon} />
                          <span className={styles.recentName}>{f.filename}</span>
                        </Link>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </aside>

          <main className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitle}>SEMUA BERKAS</div>
                {isSelecting && (
                  <div className={styles.selectionCountCenter}>
                    {selectionCount} item dipilih
                  </div>
                )}

                <div className={styles.cardActions}>
                  {isSelecting && (
                    <>
                      {/* Select all / unselect all (keeps original logic) */}
                      <button
                        onClick={() => {
                          const allSelected =
                            selectedFiles.length === contents.files.length &&
                            selectedFolders.length === contents.folders.length;
                          if (allSelected) {
                            setSelectedFiles([]);
                            setSelectedFolders([]);
                          } else {
                            setSelectedFiles(contents.files.map((f) => f.id));
                            setSelectedFolders(contents.folders);
                          }
                        }}
                        className={styles.selectAllButton}
                      >
                        {selectedFiles.length === contents.files.length &&
                        selectedFolders.length === contents.folders.length
                          ? "Batalkan Pilihan Semua"
                          : "Pilih Semua"}
                      </button>

                      {/* Compact header controls: Move (prompt) and Delete (confirm) */}
                      <button
                        onClick={() => setIsSelecting(false)}
                        className={styles.batalButton}
                      >
                        Batal
                      </button>

                      <div className={styles.headerControls}>
                        <button
                          title="Pindahkan yang dipilih"
                          className={`${styles.iconButton} ${selectionCount === 0 ? styles.disabledIconButton : ''}`}
                          disabled={selectionCount === 0}
                          aria-disabled={selectionCount === 0}
                          onClick={() => {
                            const count = selectedFiles.length + selectedFolders.length;
                            if (count === 0) {
                              setStatusMessage("❌ Tidak ada item yang dipilih.");
                              setTimeout(() => setStatusMessage(""), 3000);
                              return;
                            }
                            const dir = prompt(
                              "Masukkan direktori tujuan (contoh: folder/subfolder):\n(Isi dengan / untuk memindahkannya ke direktori root.)"
                            );
                            if (dir && dir.trim() !== "") {
                              onMove(dir.trim());
                            }
                          }}
                        >
                          <Image src="/MoveToFolder.svg" alt="move" width={20} height={20} />
                          <span className={styles.selectionBadge}>
                            {selectionCount}
                          </span>
                        </button>

                        <button
                          title="Hapus yang dipilih"
                          className={`${styles.iconButton} ${selectionCount === 0 ? styles.disabledIconButton : ''}`}
                          disabled={selectionCount === 0}
                          aria-disabled={selectionCount === 0}
                          onClick={() => {
                            const count = selectedFiles.length + selectedFolders.length;
                            if (count === 0) {
                              setStatusMessage("❌ Tidak ada item yang dipilih.");
                              setTimeout(() => setStatusMessage(""), 3000);
                              return;
                            }
                            if (
                              confirm(
                                `Apakah Anda yakin ingin menghapus ${count} item?`
                              )
                            ) {
                              onDelete();
                            }
                          }}
                        >
                          <Image src="/Icon_Trash.svg" alt="delete" width={20} height={20} />
                          <span className={styles.selectionBadge}>
                            {selectionCount}
                          </span>
                        </button>
                      </div>
                    </>
                  )}

                  <button
                    onClick={() => setIsSelecting(!isSelecting)}
                    className={styles.selectIconButton}
                    title={!isSelecting ? "Pilih" : "Batal"}
                  >
                    {<Image src={isSelecting ? "/RadioButtonChecked.svg" : "/RadioButtonUnchecked.svg"} alt="select" width={20} height={20} />}
                  </button>
                </div>
              </div>

              <div className={styles.cardBody}>
                {contents.folders.map(folder => {
                  const encodedFolder = encodeURIComponent(folder);
                  const href = `/files/${currentPath ? `${encodeURIComponent(currentPath)}/${encodedFolder}` : encodedFolder}`;
                  return (
                    <Link
                      key={folder}
                      href={isSelecting ? "#" : `/files/${currentPath ? `${encodeURIComponent(currentPath)}/${encodedFolder}` : encodedFolder}`}
                      className={styles.row}
                      onClick={(e) => {
                        if (isSelecting) {
                          e.preventDefault()
                          setSelectedFolders((prev: string[]) =>
                            prev.includes(folder) ? prev.filter((f: string) => f !== folder) : [...prev, folder]
                          )
                          return
                        }
                        const target = e.target as HTMLElement
                        // If a button inside the row was clicked, prevent Link navigation.
                        if (target.closest('button')) {
                          e.preventDefault()
                          return
                        }
                        // If the click came from an INPUT, do nothing here — let the INPUT handle it.
                      }}
                    >
                      <div className={styles.rowLeft}>
                        {isSelecting && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedFolders((prev: string[]) =>
                                prev.includes(folder) ? prev.filter((f: string) => f !== folder) : [...prev, folder]
                              )
                            }}
                            className={styles.checkboxButton}
                            title="Select folder"
                          >
                            <Image
                              src={selectedFolders.includes(folder) ? "/RadioButtonChecked.svg" : "/RadioButtonUnchecked.svg"}
                              alt="checkbox"
                              width={20}
                              height={20}
                            />
                          </button>
                        )}
                        <Image src="/Folder.svg" alt="folder" width={24} height={24} className={styles.rowIcon} />
                        <span className={styles.rowName}>{folder}</span>
                      </div>
                      <div className={styles.rowRight}>
                        <button
                          onClick={(e) => {
                            e.preventDefault(); // Prevent row link click
                            const newName = prompt('Masukkan nama baru untuk folder:', folder)
                            if (newName && newName !== folder) {
                              const sourceDir = currentPath ? `${currentPath}/${folder}` : folder
                              handleRenameFolder(sourceDir, newName)
                            }
                          }}
                          className={styles.renameIcon}
                          title="Ubah nama folder"
                        >
                          <Image src="/Edit.svg" alt="edit" width={16} height={16} />
                        </button>
                      </div>
                    </Link>
                  )
                })}

                {contents.files.map(file => {
                  const encodedFilename = encodeURIComponent(file.filename);
                  const href = `/files/${currentPath ? `${encodeURIComponent(currentPath)}/${encodedFilename}` : encodedFilename}`;
                  return (
                    <Link
                      key={file.id}
                      href={isSelecting ? "#" : `/files/${currentPath ? `${encodeURIComponent(currentPath)}/${encodedFilename}` : encodedFilename}`}
                      className={styles.row}
                      onClick={(e) => {
                        if (isSelecting) {
                          e.preventDefault()
                          setSelectedFiles((prev: number[]) =>
                            prev.includes(file.id) ? prev.filter((id: number) => id !== file.id) : [...prev, file.id]
                          )
                          return
                        }
                        const target = e.target as HTMLElement
                        // If a button inside the row was clicked, prevent Link navigation.
                        if (target.closest('button')) {
                          e.preventDefault()
                          return
                        }
                        // If the click came from an INPUT, do nothing here — let the INPUT handle it.
                      }}
                    >
                      <div className={styles.rowLeft}>
                        {isSelecting && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedFiles((prev: number[]) =>
                                prev.includes(file.id) ? prev.filter((id: number) => id !== file.id) : [...prev, file.id]
                              )
                            }}
                            className={styles.checkboxButton}
                            title="Select file"
                          >
                            <Image
                              src={selectedFiles.includes(file.id) ? "/RadioButtonChecked.svg" : "/RadioButtonUnchecked.svg"}
                              alt="checkbox"
                              width={20}
                              height={20}
                            />
                          </button>
                        )}
                        <Image src="/File.svg" alt="file" width={20} height={20} className={styles.rowIcon} />
                        <span className={styles.rowName}>{file.filename}</span>
                      </div>
                      <div className={styles.rowRight}>
                        <span className={styles.timestamp}>{formatLocalDate(file.uploaded_at)}</span>
                        <button
                          onClick={(e) => {
                            e.preventDefault(); // Prevent row link click
                            const newName = prompt('Masukkan nama baru untuk berkas:', file.filename)
                            if (newName && newName !== file.filename) {
                              handleRenameFile(file.id, newName)
                            }
                          }}
                          className={styles.renameIcon}
                          title="Ubah nama berkas"
                        >
                          <Image src="/Edit.svg" alt="edit" width={16} height={16} />
                        </button>
                      </div>
                    </Link>
                  )
                })}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------
   FileView Component
------------------------------ */
function FileView({ file, files }: { file: FileItem, files?: FileItem[] }) {
  const searchParams = useSearchParams()
  const pathname = usePathname()
  const action = searchParams.get('action')

  const [content, setContent] = useState<string>("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    const fetchContent = async () => {
      try {
        if (!file.uploaded_url) {
          throw new Error("Tidak ada uploaded_url untuk berkas.")
        }
        const res = await fetch(file.uploaded_url)
        if (!res.ok) {
          const errorMessage = await getErrorMessageFromResponse(res)
          throw new Error(errorMessage)
        }
        const text = await res.text()
        if (mounted) setContent(text)
      } catch (err) {
        if (mounted) setContent(`Gagal memuat isi berkas: ${err instanceof Error ? err.message : 'Kesalahan tidak diketahui'}`)
      } finally {
        if (mounted) setLoading(false)
      }
    }
    fetchContent()
    return () => { mounted = false }
  }, [file.uploaded_url])

  // View: redirect to file
  if (action === 'view' || action === 'download') {
    // Wait for content-load to finish so we know file.uploaded_url is available.
    if (typeof window !== 'undefined' && !loading && file.uploaded_url) {
      // Redirect to our new proxy endpoint that will set Content-Disposition
      const proxyUrl = `/api/files/${file.id}/raw?action=${encodeURIComponent(action)}`;
      window.location.href = proxyUrl;
    }
    return null;
  }

  // Default embedded view
  const pathSegments = file.directory && file.directory !== "/" ? file.directory.split('/').filter(seg => seg) : []
  const recentFiles = (files || []).slice(0, 5)

  return (
    <div>
      <Navbar />
      <div className={styles.container}>
        <h1 className={styles.title}>{file.filename}</h1>
        <div className={styles.breadcrumb}>
          <Link href="/files">Beranda</Link>
          {pathSegments.map((seg, i) => (
            <span key={i}>
              {" / "}
              <Link href={`/files/${encodeURIComponent(pathSegments.slice(0, i + 1).join("/"))}`}>{seg}</Link>
            </span>
          ))}
          <span>{" / "}{file.filename}</span>
        </div>

        <div className={styles.filesLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>BERKAS TERKINI</div>
              <div className={styles.panelBody}>
                {recentFiles.length === 0 ? (
                  <div className={styles.empty}>Tidak ada berkas terkini</div>
                ) : (
                  recentFiles.map(f => {
                    const filePath = f.file_path.replace(/^datasets\/csvs\//, '')
                    return (
                      <div key={f.id} className={styles.recentItem}>
                        <Link href={`/files/${encodeURIComponent(filePath)}`} className={styles.recentLink}>
                          <Image src="/File.svg" alt="file" width={20} height={20} className={styles.icon} />
                          <span className={styles.recentName}>{f.filename}</span>
                        </Link>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </aside>

          <main className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitle}>{file.filename}</div>
                <div className={styles.cardActions}>
                  <a
                    href={`/api/files/${file.id}/raw?action=view`}
                    className={styles.rawFileButton}
                    target="_blank"
                  >
                    Lihat
                  </a>
                  <a
                    href={`/api/files/${file.id}/raw?action=download`}
                    className={styles.downloadFileButton}
                    target="_blank"
                  >
                    Unduh
                  </a>
                </div>
              </div>

              <div className={styles.cardBody}>
                {loading ? <div>Memuat isi...</div> : (
                  <pre className={styles.fileContent}>{content}</pre>
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------
   Directory Helper
------------------------------ */
function getDirectoryContents(files: FileItem[], currentPath: string): { folders: string[], files: FileItem[] } {
  const currentDir = currentPath ? `/${currentPath}` : "/"

  const directFiles = files.filter(f => f.directory === currentDir)
  const subFolders = new Set<string>()

  files.forEach(f => {
    if (f.directory.startsWith(currentDir) && f.directory !== currentDir) {
      let remaining = f.directory.slice(currentDir.length)
      if (remaining.startsWith("/")) remaining = remaining.slice(1)
      const nextPart = remaining.split("/")[0]
      if (nextPart) subFolders.add(nextPart)
    }
  })

  const folders = Array.from(subFolders).sort()
  const sortedFiles = directFiles.sort((a, b) => {
    const splitName = (fullName: string) => {
      const lastDot = fullName.lastIndexOf('.')
      if (lastDot === -1) return [fullName.toLowerCase(), '']
      return [fullName.slice(0, lastDot).toLowerCase(), fullName.slice(lastDot + 1).toLowerCase()]
    }

    const [baseA, extA] = splitName(a.filename)
    const [baseB, extB] = splitName(b.filename)

    const cmpBase = baseA.localeCompare(baseB)
    if (cmpBase !== 0) return cmpBase

    const cmpExt = extA.localeCompare(extB)
    if (cmpExt !== 0) return cmpExt

    // Sort by file path if name and extension are identical
    const pathA = String(a.file_path || '').replace(/^datasets\/csvs\//, '').toLowerCase()
    const pathB = String(b.file_path || '').replace(/^datasets\/csvs\//, '').toLowerCase()
    return pathA.localeCompare(pathB)
  })
  return { folders, files: sortedFiles }
}

/* ------------------------------
   Duplicate Check Helper
------------------------------ */
function checkForDuplicates(
  files: FileItem[],
  selectedFiles: number[],
  selectedFolders: string[],
  currentPath: string,
  targetDir: string
): string | null {
  // Normalize targetDir
  const normalizedTargetDir = targetDir === '/' ? '' : targetDir;

  // Check files
  for (const fileId of selectedFiles) {
    const file = files.find(f => f.id === fileId);
    if (!file) continue;
    const filename = file.filename;
    const newPath = normalizedTargetDir ? `datasets/csvs/${normalizedTargetDir}/${filename}` : `datasets/csvs/${filename}`;

    // Check if a file with this name exists (case-insensitive)
    if (files.some(f => f.file_path.toLowerCase() === newPath.toLowerCase())) {
      return "Berkas dengan nama ini sudah ada di direktori tujuan.";
    }

    // Check if a folder with the exact same name exists (case-insensitive)
    const potentialFolderPath = normalizedTargetDir ? `datasets/csvs/${normalizedTargetDir}/${filename}/` : `datasets/csvs/${filename}/`;
    if (files.some(f => f.file_path.toLowerCase().startsWith(potentialFolderPath.toLowerCase()))) {
      return "Folder dengan nama ini sudah ada di direktori tujuan.";
    }
  }

  // Check folders
  for (const folderName of selectedFolders) {
    const newFolderPrefix = normalizedTargetDir ? `datasets/csvs/${normalizedTargetDir}/${folderName}/` : `datasets/csvs/${folderName}/`;

    // Check if a folder with this name exists (case-insensitive)
    if (files.some(f => f.file_path.toLowerCase().startsWith(newFolderPrefix.toLowerCase()))) {
      return "Folder dengan nama ini sudah ada di direktori tujuan.";
    }

    // Check if a file with the exact same name exists (case-insensitive)
    const newFilePath = normalizedTargetDir ? `datasets/csvs/${normalizedTargetDir}/${folderName}` : `datasets/csvs/${folderName}`;
    if (files.some(f => f.file_path.toLowerCase() === newFilePath.toLowerCase())) {
      return "Berkas dengan nama ini sudah ada di direktori tujuan.";
    }
  }

  return null;
}
