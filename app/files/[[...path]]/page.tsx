"use client"

import { useEffect, useState } from "react"
import { useParams, useSearchParams, usePathname } from "next/navigation"
import Link from "next/link"
import { Navbar } from "@/components/navbar_wave"
import styles from "@/app/files/files.module.css"
import { fetchJSON } from "@/app/lib/fetchJSON"

/* ------------------------------
   Interfaces
------------------------------ */
export interface FileItem {
  id: number
  file_path: string
  file_url: string
  filename: string
  size: number | null
  directory: string
  uploaded_at: string
}

/* ------------------------------
   Main Page Component
------------------------------ */
export default function FilesCatchAllPage() {
  const params = useParams()
  const path = Array.isArray(params?.path) ? params.path.join('/') : params?.path || ""

  const [files, setFiles] = useState<FileItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchFiles = async () => {
      try {
        const data = await fetchJSON<{results?: FileItem[], count?: number} | FileItem[]>("/dataset/files/")
        const filesData = Array.isArray(data) ? data : data.results || []
        setFiles(filesData)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load files")
      } finally {
        setLoading(false)
      }
    }
    fetchFiles()
  }, [])

  if (loading) return <div>Loading...</div>
  if (error) return <div>Error: {error}</div>

  const isFile = Array.isArray(files) && files.some(f => f.file_path === `datasets/csvs/${path}`)
  if (isFile) {
    const file = files.find(f => f.file_path === `datasets/csvs/${path}`)!
    return <FileView file={file} files={files} />
  }

  const contents = getDirectoryContents(files, path)
  return <DirectoryView contents={contents} currentPath={path} files={files} />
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
  files
}: {
  contents: { folders: string[], files: FileItem[] },
  currentPath: string,
  files: FileItem[]
}) {
  const pathSegments = currentPath ? currentPath.split('/') : []
  const recentFiles = files.slice(0, 5)

  if (contents.folders.length === 0 && contents.files.length === 0) {
    return (
      <div>
        <Navbar />
        <div className={styles.container}>
          <h1 className={styles.title}>Files</h1>
          <p>No files found in this directory.</p>
          <details>
            <summary>Debug: Raw API Response</summary>
            <pre>{JSON.stringify(files, null, 2)}</pre>
          </details>
        </div>
      </div>
    )
  }

  return (
    <div>
      <Navbar />
      <div className={styles.container}>
        <h1 className={styles.title}>Files</h1>

        <div className={styles.breadcrumb}>
          <Link href="/files">Home</Link>
          {pathSegments.map((seg, i) => (
            <span key={i}>
              {" / "}
              <Link href={`/files/${pathSegments.slice(0, i + 1).join("/")}`}>{seg}</Link>
            </span>
          ))}
        </div>

        <div className={styles.filesLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>RECENT FILES</div>
              <div className={styles.panelBody}>
                {recentFiles.length === 0 ? (
                  <div className={styles.empty}>No recent files</div>
                ) : (
                  recentFiles.map(f => (
                    <div key={f.id} className={styles.recentItem}>
                      <Link
                        href={`/files/${currentPath ? `${currentPath}/${f.filename}` : f.filename}`}
                        className={styles.recentLink}
                      >
                        <span className={styles.icon}>📄</span>
                        <span className={styles.recentName}>{f.filename}</span>
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>

          <main className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitle}>ALL FILES</div>
                <div className={styles.cardActions}>
                  <span className={styles.actionIcon}>🔎</span>
                  <span className={styles.actionIcon}>⚙️</span>
                </div>
              </div>

              <div className={styles.cardBody}>
                {contents.folders.map(folder => (
                  <div key={folder} className={styles.row}>
                    <div className={styles.rowLeft}>
                      <Link
                        href={`/files/${currentPath ? `${currentPath}/${folder}` : folder}`}
                        className={styles.rowLink}
                      >
                        <span className={styles.rowIcon}>📁</span>
                        <span className={styles.rowName}>{folder}</span>
                      </Link>
                    </div>
                    <div className={styles.rowRight}></div>
                  </div>
                ))}

                {contents.files.map((file, idx) => (
                  <div key={file.id} className={`${styles.row}`}>
                    <div className={styles.rowLeft}>
                      <Link
                        href={`/files/${currentPath ? `${currentPath}/${file.filename}` : file.filename}`}
                        className={styles.rowLink}
                      >
                        <span className={styles.rowIcon}>📄</span>
                        <span className={styles.rowName}>{file.filename}</span>
                      </Link>
                    </div>
                    <div className={styles.rowRight}>
                      <span className={styles.timestamp}>
                        {formatLocalDate(file.uploaded_at)}
                      </span>
                    </div>
                  </div>
                ))}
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
        const res = await fetch(file.file_url)
        const text = await res.text()
        if (mounted) setContent(text)
      } catch {
        if (mounted) setContent("Failed to load file content")
      } finally {
        if (mounted) setLoading(false)
      }
    }
    fetchContent()
    return () => { mounted = false }
  }, [file.file_url])

  // Download: trigger download and show message
  if (action === 'download') {
    if (typeof window !== 'undefined' && !loading) {
      const a = document.createElement('a')
      a.href = file.file_url
      a.download = file.filename
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
    }
    return null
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
          <Link href="/files">Home</Link>
          {pathSegments.map((seg, i) => (
            <span key={i}>
              {" / "}
              <Link href={`/files/${pathSegments.slice(0, i + 1).join("/")}`}>{seg}</Link>
            </span>
          ))}
          <span>{" / "}{file.filename}</span>
        </div>

        <div className={styles.filesLayout}>
          <aside className={styles.sidebar}>
            <div className={styles.panel}>
              <div className={styles.panelHeader}>RECENT FILES</div>
              <div className={styles.panelBody}>
                {recentFiles.length === 0 ? (
                  <div className={styles.empty}>No recent files</div>
                ) : (
                  recentFiles.map(f => (
                    <div key={f.id} className={styles.recentItem}>
                      <Link href={`/files/${f.filename}`} className={styles.recentLink}>
                        <span className={styles.icon}>📄</span>
                        <span className={styles.recentName}>{f.filename}</span>
                      </Link>
                    </div>
                  ))
                )}
              </div>
            </div>
          </aside>

          <main className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitle}>{file.filename}</div>
                <div className={styles.cardActions}>
                  <Link href={`${pathname}?action=download`} className={styles.downloadFileButton}>Download</Link>
                </div>
              </div>

              <div className={styles.cardBody}>
                {loading ? <div>Loading content...</div> : (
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
  const sortedFiles = directFiles.sort((a, b) => a.filename.localeCompare(b.filename))
  return { folders, files: sortedFiles }
}
