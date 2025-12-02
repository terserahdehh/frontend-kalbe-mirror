import type { CSSProperties } from "react";
import Image from "next/image";
import styles from "./css/wave-banner-white-long.module.css";

type Props = {
  style?: CSSProperties
  className?: string;
};

export function WaveBannerWhiteLong({ style, className }: Props) {
  return (
    <div className={`${styles.container} ${className ?? ""}`} style={style}>
      <Image
        src="/wave-upside.svg"
        alt=""
        aria-hidden="true"
        className={styles.desktop}
        width={1920}
        height={200}
        priority
      />

      <Image
        src="/wave-alt-short.svg"
        alt=""
        aria-hidden="true"
        className={styles.mobile}
        width={768}
        height={150}
      />
    </div>
  );
}