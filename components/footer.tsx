import styles from "./css/footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <p className={styles.text}>
          © 2025 Kalbe K-SCAN OCR Document Processing. All rights reserved.
        </p>
      </div>
    </footer>
  );
}