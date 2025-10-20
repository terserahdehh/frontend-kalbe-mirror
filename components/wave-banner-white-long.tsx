"use client";

import type { CSSProperties } from "react";
import styles from "./css/wave-banner-white-long.module.css";

type Props = {
  /** Optional per-instance overrides via CSS variables */
  style?: CSSProperties & {
    ["--wave-h-mobile"]?: string;
    ["--wave-h-desktop"]?: string;
    ["--wave-maxh-desktop"]?: string;
    ["--wave-bottom"]?: string;
  };
  /** Optional className hook so page CSS can target this instance */
  className?: string;
};

export function WaveBannerWhiteLong({ style, className }: Props) {
  return (
    <div className={`${styles.container} ${className ?? ""}`} style={style}>
      <img
        src="/wave-upside.svg"
        alt=""
        aria-hidden="true"
        className={styles.desktop}
      />

      <img
        src="/wave-alt-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.mobile}
      />
    </div>
  );
}
