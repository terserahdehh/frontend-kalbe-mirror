"use client";

import styles from "./css/wave-banner.module.css";

type Props = {
  /** Optional one-off overrides */
  style?: React.CSSProperties; // e.g. { '--wave-h-mobile': '32rem' } as any
};

export function WaveBanner({ style }: Props) {
  return (
    <div className={styles.waveContainer} style={style as React.CSSProperties}>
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
  );
}
