"use client";

import styles from "./css/wave-banner.module.css";

type Props = {
  style?: React.CSSProperties; 
};

export function WaveBanner({ style }: Props) {
  return (
    <div className={styles.container} style={style}>
      <img
        src="/wave.svg"
        alt=""
        aria-hidden="true"
        className={styles.desktop}
      />
      
      <img
        src="/wave-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.mobile}
      />
    </div>
  );
}
