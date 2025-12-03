"use client";

import Image from "next/image";
import styles from "./css/wave-banner.module.css";

type Props = {
  style?: React.CSSProperties; 
};

export function WaveBanner({ style }: Props) {
  return (
    <div className={styles.container} style={style}>
      <Image
        src="/wave.svg"
        alt=""
        aria-hidden="true"
        className={styles.desktop}
        width={1920}
        height={200}
        priority
      />
      
      <Image
        src="/wave-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.mobile}
        width={620}
        height={200}
      />
    </div>
  );
}
