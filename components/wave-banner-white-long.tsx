"use client"

import styles from "../app/authentication/register/page.module.css"

export function WaveBannerWhiteLong() {
  return (
    <div className={styles.waveContainer}>
      <img
        src="/wave-upside.svg"
        alt=""
        aria-hidden="true"
        className={styles.waveDesktop}
      />
      
      <img
        src="/wave-alt-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.waveMobile}
      />
    </div>
  )
}
