import type { CSSProperties } from "react";
import styles from "./css/wave-banner-white-long.module.css";

type Props = {
  /** Optional per-instance overrides via CSS variables */
  style?: CSSProperties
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
        src="/wave-upside.svg"
        alt=""
        aria-hidden="true"
        className={styles.mobile}
      />
    </div>
  );
}