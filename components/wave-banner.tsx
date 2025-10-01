"use client"

import styles from "../app/landing-page/page.module.css"

export function WaveBanner() {
  return (
    <div className={styles.waveContainer}>
      <img
        src="/wave.svg"
        alt=""
        aria-hidden="true"
        className={styles.waveDesktop}
      />
      
      <img
        src="/wave-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.waveMobile}
      />
    </div>
  )
}
