"use client";

import React from "react";
import styles from "./css/loading.module.css"; 

type Props = {
  show: boolean;
  logoSrc?: string;
  spinnerSrc?: string;
};

export default function LoadingOverlay({
  show,
  logoSrc = "/kalbe-logo-2.svg",
  spinnerSrc = "/spinner.svg",
}: Props) {
  if (!show) return null;

  return (
    <main className={styles.page} role="status" aria-live="polite">
      <div className={styles.center}>
        {logoSrc && (<img src={logoSrc} alt="Kalbe DNA logo" className={styles.heroLogo}/>)}
        <img src={spinnerSrc} alt="Loading..." className={styles.spinner} />
      </div>
    </main>
  );
}
