"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { Navbar } from "@/components/navbar_wave"
import { fetchJSON } from "@/app/lib/fetchJSON"
import styles from "../files.module.css"

interface FileItem {
  id: number
  file_path: string
  file_url: string
  filename: string
  size: number | null
  directory: string
  uploaded_at: string
}

export default function FilesPathPage() {
  const params = useParams()
  const path = Array.isArray(params.path) ? params.path.join('/') : params.path || ""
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

  // Check if current path is a file
  const isFile = Array.isArray(files) && files.some(f => f.file_path === `datasets/csvs/${path}`)
  if (isFile) {
    const file = files.find(f => f.file_path === `datasets/csvs/${path}`)!
    return <FileView file={file} />
  }

  // It's a directory, list contents
  const contents = getDirectoryContents(files, path)
  return <DirectoryView contents={contents} currentPath={path} files={files} />
}

function getDirectoryContents(files: FileItem[], currentPath: string): { folders: string[], files: FileItem[] } {
  const currentDir = currentPath ? `/${currentPath}` : "/"

  const directFiles = files.filter(f => f.directory === currentDir)
  const subFolders = new Set<string>()

  files.forEach(f => {
    if (f.directory.startsWith(currentDir) && f.directory !== currentDir) {
      let remaining = f.directory.slice(currentDir.length)
      if (remaining.startsWith('/')) {
        remaining = remaining.slice(1)
      }
      const nextPart = remaining.split('/')[0]
      if (nextPart) subFolders.add(nextPart)
    }
  })

  const folders = Array.from(subFolders).sort()
  const sortedFiles = directFiles.sort((a, b) => a.filename.localeCompare(b.filename))

  return { folders, files: sortedFiles }
}

function DirectoryView({ contents, currentPath, files }: { contents: { folders: string[], files: FileItem[] }, currentPath: string, files: FileItem[] }) {
  const pathSegments = currentPath ? currentPath.split('/') : []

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
        {pathSegments.length > 0 && (
          <div className={styles.breadcrumb}>
            <Link href="/files">Home</Link>
            {pathSegments.map((seg, i) => (
              <span key={i}>
                / <Link href={`/files/${pathSegments.slice(0, i+1).join('/')}`}>{seg}</Link>
              </span>
            ))}
          </div>
        )}
        <div className={styles.list}>
          {contents.folders.map(folder => (
            <div key={folder} className={styles.item}>
              <Link href={`/files/${currentPath ? `${currentPath}/${folder}` : folder}`} className={styles.folder}>
                📁 {folder}
              </Link>
            </div>
          ))}
          {contents.files.map(file => (
            <div key={file.id} className={styles.item}>
              <Link href={`/files/${currentPath ? `${currentPath}/${file.filename}` : file.filename}`} className={styles.file}>
                📄 {file.filename}
              </Link>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function FileView({ file }: { file: FileItem }) {
  const [content, setContent] = useState<string>("")
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const res = await fetch(file.file_url)
        const text = await res.text()
        setContent(text)
      } catch (err) {
        setContent("Failed to load file content")
      } finally {
        setLoading(false)
      }
    }
    fetchContent()
  }, [file.file_url])

  const pathSegments = file.directory ? file.directory.split('/') : []

  return (
    <div>
      <Navbar />
      <div className={styles.container}>
        <h1 className={styles.title}>{file.filename}</h1>
        <div className={styles.breadcrumb}>
          <Link href="/files">Home</Link>
          {pathSegments.map((seg, i) => (
            <span key={i}>
              / <Link href={`/files/${pathSegments.slice(0, i+1).join('/')}`}>{seg}</Link>
            </span>
          ))}
          <span> / {file.filename}</span>
        </div>
        {loading ? <div>Loading content...</div> : (
          <pre className={styles.fileContent}>{content}</pre>
        )}
      </div>
    </div>
  )
}
