import Image from "next/image";
import styles from "./css/footer.module.css";

export function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerContainer}>

        {/* LEFT */}
        <div className={styles.footerLeft}>
          <div className={styles.footerLogo}>
            <Image
              src="./kalbe-logo-1.svg"
              alt="Kalbe"
              width={120}
              height={120}
            />
          </div>

          <div className={styles.footerAddress}>
            <p>HEAD OFFICE</p>
            <p>Gedung KALBE</p>
            <p>Jl. Let. Jend Suprapto Kav 4 Jakarta 10510 - Indonesia</p>
          </div>
        </div>

        {/* RIGHT */}
        <div className={styles.footerRight}>

          {/* Social Icons */}
          <div className={styles.footerSocials}>
            <IconLink src="./facebook-icon.svg" title="Facebook" href="https://www.facebook.com/KalbeFarma.Tbk/" />
            <IconLink src="./instagram-icon.svg" title="Instagram" href="https://www.instagram.com/ptkalbefarmatbk/" />
            <IconLink src="./linkedin-icon.svg" title="LinkedIn" href="https://id.linkedin.com/company/pt-kalbe-farma" />
          </div>

          {/* Policies */}
          <div className={styles.footerPolicies}>
            <a href="/en/cookie-policy">Cookie Policy</a>
            <span>|</span>
            <a href="/en/privacy-policy">Privacy Policy</a>
          </div>
        </div>

      </div>
    </footer>
  );
}

interface IconProps {
  src: string;
  title: string;
  href: string;
}

function IconLink({ src, title, href }: IconProps) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={styles.footerIcon}>
      <Image src={src} width={28} height={28} alt={title} />
    </a>
  );
}
