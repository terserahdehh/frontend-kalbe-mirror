"use client"

import styles from "../app/landing-page/page.module.css"

export function WaveBannerWhiteLong() {
  return (
    <div className={styles.waveContainer}>
      <img
        src="/wave-alt.svg"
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
