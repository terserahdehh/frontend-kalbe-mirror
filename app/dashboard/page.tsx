"use client"

import { Navbar } from "@/components/navbar_wave"
import { useEffect, useState } from "react"
import styles from "./page.module.css"

interface RecentFile {
  name: string
  updated_at: string
}

interface RecentFeature {
  feature_key: string
  last_used_at: string
  count: number
}

export default function Dashboard() {
  const [recentFiles, setRecentFiles] = useState<RecentFile[]>([])
  const [recentFeatures, setRecentFeatures] = useState<RecentFeature[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [filesResp, featuresResp] = await Promise.all([
          fetch("/api/dashboard/recent-files"),
          fetch("/api/dashboard/recent-features")
        ])

        if (!filesResp.ok) throw new Error(`Failed to fetch recent files: ${filesResp.status}`)
        if (!featuresResp.ok) throw new Error(`Failed to fetch recent features: ${featuresResp.status}`)

        setRecentFiles(await filesResp.json())
        setRecentFeatures(await featuresResp.json())
      } catch (err: any) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchData()
  }, [])

  if (loading) {
    return (
      <div className={styles.container}>
        <Navbar />
        <main className={styles.main}>
          <div className={`${styles.loadingSkeleton} ${styles.animatePulse}`}>
            <div className={styles.loadingTitle}></div>
            <div className={styles.spaceY6}>
              {[1, 2].map((i) => (
                <div key={i} className={styles.loadingSection}>
                  <div className={styles.loadingSectionTitle}></div>
                  <div className={styles.spaceY3}>
                    {[1, 2, 3].map((j) => (
                      <div key={j} className={styles.loadingItem}></div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </main>
      </div>
    )
  }

  if (error) {
    return (
      <div className={styles.container}>
        <Navbar />
        <main className={styles.mainCentered}>
          <h1 className={styles.title}>Dashboard</h1>
          <div className={styles.errorContainer}>
            <p className={styles.errorText}>{error}</p>
          </div>
        </main>
      </div>
    )
  }

  return (
    <div className={styles.container}>
      <Navbar />
      <main className={styles.main}>
        <h1 className={styles.title}>Dashboard</h1>

        <div className={styles.spaceY6}>
          {/* Recent Files */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Recent Files</h2>
            {recentFiles.length === 0 ? (
              <p className={styles.noData}>No recent files</p>
            ) : (
              <ul className={styles.list}>
                {recentFiles.map((file, idx) => (
                  <li key={idx} className={styles.listItem}>
                    <span className={styles.itemName}>{file.name}</span>
                    <span className={styles.itemDate}>{new Date(file.updated_at).toLocaleDateString()}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Recent Features */}
          <div className={styles.section}>
            <h2 className={styles.sectionTitle}>Recent Features</h2>
            {recentFeatures.length === 0 ? (
              <p className={styles.noData}>No recent features</p>
            ) : (
              <ul className={styles.list}>
                {recentFeatures.map((feature, idx) => (
                  <li key={idx} className={styles.listItem}>
                    <span className={styles.itemName}>{feature.feature_key}</span>
                    <span className={styles.itemDate}>
                      Used {feature.count} times, last: {new Date(feature.last_used_at).toLocaleDateString()}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
