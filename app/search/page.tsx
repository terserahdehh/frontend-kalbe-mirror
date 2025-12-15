"use client"

import Link from "next/link"
import { Suspense } from "react"
import { Navbar } from "@/components/navbar_wave"
import styles from "@/app/files/files.module.css"
import SearchBarClient from '@/components/search-bar-client'
import { useSearchParams } from "next/navigation"
import { useEffect, useState } from "react"

function formatLocalDate(utcString: string) {
  const date = new Date(utcString)
  const pad = (n: number) => String(n).padStart(2, '0')
  const hours = pad(date.getHours())
  const minutes = pad(date.getMinutes())
  const day = pad(date.getDate())
  const month = pad(date.getMonth() + 1)
  const year = date.getFullYear()
  return `${hours}:${minutes} ${day}/${month}/${year}`
}

async function fetchSearch(query: string) {
  const url = `/api/search?q=${encodeURIComponent(query)}`
  const res = await fetch(url, { cache: 'no-store' })
  if (!res.ok) {
    try {
      const err = await res.json()
      throw new Error(err.error || err.message || 'Search failed')
    } catch (e) {
      throw new Error('Search failed')
    }
  }
  return res.json()
}

function SearchPageContent() {
  const searchParams = useSearchParams()
  const query = searchParams.get('query') || ''

  const [results, setResults] = useState<any[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (query) {
      setLoading(true)
      fetchSearch(query)
        .then(data => {
          setResults(
            Array.isArray(data.files)
              ? [...data.files].sort((a, b) => {
                const splitName = (fullName: string) => {
                  const lastDot = fullName.lastIndexOf('.')
                  if (lastDot === -1) return [fullName.toLowerCase(), '']
                  return [fullName.slice(0, lastDot).toLowerCase(), fullName.slice(lastDot + 1).toLowerCase()]
                }

                const [baseA, extA] = splitName(a.name || '')
                const [baseB, extB] = splitName(b.name || '')

                const cmpBase = baseA.localeCompare(baseB)
                if (cmpBase !== 0) return cmpBase

                const cmpExt = extA.localeCompare(extB)
                if (cmpExt !== 0) return cmpExt

                // Sort by file path if name and extension are identical
                const pathA = String(a.file_path || '').replace(/^datasets\/csvs\//, '').toLowerCase()
                const pathB = String(b.file_path || '').replace(/^datasets\/csvs\//, '').toLowerCase()
                return pathA.localeCompare(pathB)
              }) : []
          )
          setErrorMessage(null)
        })
        .catch(err => {
          setErrorMessage(err instanceof Error ? err.message : 'Gagal melakukan pencarian')
          setResults([])
        })
        .finally(() => {
          setLoading(false)
        })
    } else {
      setResults([])
      setErrorMessage(null)
    }
  }, [query])

  return (
    <div>
      <Navbar />
      <div className={styles.container}>
        <div className={styles.searchWrapper}>
          <SearchBarClient initialValue={query} />
        </div>

        <h1 className={styles.title}>Hasil Pencarian</h1>

        <div className={styles.resultsTitle}>
          {loading ? (
            <div>Memuat...</div>
          ) : query ? (
            <p>Menampilkan {results.length} hasil untuk &quot;{query}&quot;</p>
          ) : (
            <p>Masukkan kata kunci pencarian.</p>
          )}

          {errorMessage && <div style={{ color: 'red' }}>Error: {errorMessage}</div>}
        </div>

        <div className={styles.filesLayout}>
          <main className={styles.main}>
            <div className={styles.card}>
              <div className={styles.cardHeader}>
                <div className={styles.cardTitle}>HASIL</div>
              </div>

              <div className={styles.cardBody}>
                {results.length === 0 && query && !loading ? (
                  <div className={styles.empty}>Tidak ada hasil.</div>
                ) : (
                  results.map((f: any) => {
                    const filePath = String(f.file_path || '').replace(/^datasets\/csvs\//, '')
                    const filename = f.name

                    // Split path into segments and encode each segment individually
                    const pathSegments = filePath.split('/').map(encodeURIComponent)
                    const fileLink = `/files/${pathSegments.join('/')}`

                    let directorySegments = pathSegments.slice(0, -1) // remove filename
                    let directoryLink = directorySegments.length > 0 ? `/files/${directorySegments.join('/')}` : '/files'

                    let directory = filePath.split('/').slice(0, -1).join('/') // display directory
                    if (!directory) directory = '/'

                    return (
                      <div key={f.id} className={styles.row}>
                        <Link
                          href={fileLink}
                          className={styles.fileLinkOverlay}
                          aria-label={`Open ${filename}`}
                        />

                        <div className={styles.rowLeft}>
                          <span className={styles.rowIcon}>📄</span>
                          <div className={styles.rowNameContainer}>
                            <span className={styles.rowName}>{filename}</span>
                            {directory && <span className={styles.rowDirectory}>📁 {directory}</span>}
                          </div>
                        </div>
                        <div className={styles.rowRight}>
                          <span className={styles.timestamp}>{f.created_at ? formatLocalDate(f.created_at) : ''}</span>
                          {directory && (
                            <Link href={directoryLink} className={styles.gotoDirectoryButton}>
                              Buka direktori
                            </Link>
                          )}
                        </div>
                      </div>
                    )
                  })
                )}
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  )
}

export default function SearchPage() {
  return (
    <Suspense fallback={
      <div>
        <Navbar />
        <div className={styles.container}>
          <div className={styles.searchWrapper}>
            <SearchBarClient initialValue="" />
          </div>
          <h1 className={styles.title}>Hasil Pencarian</h1>
          <div className={styles.resultsTitle}>
            <div>Memuat...</div>
          </div>
        </div>
      </div>
    }>
      <SearchPageContent />
    </Suspense>
  )
}
