"use client"

type NavbarProps = {
  title: string
}

export function Navbar({ title }: NavbarProps) {
  return (
    <header className="navbar">
      <div className="brand">K-SCAN</div>

      <nav className="navlinks" aria-label="Utama">
        <a className="navlink" href="/#/">Beranda</a>
        <a className="navlink" href="/#/files">Berkas</a>
        <a className="navlink" href="/ocr">Percobaan</a>
        <a className="navlink" href="/#/chatbot">Chatbot</a>
        <a className="navlink navlinkActive" href="/password-reset">
          Pengaturan
        </a>
      </nav>

      <a
        className="backbtn"
        href="javascript:history.back()"
        aria-label="Kembali"
        title="Kembali"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="15 18 9 12 15 6"></polyline>
        </svg>
      </a>

      {/* Dynamic title */}
      <div className="title">{title}</div>
    </header>
  )
}

