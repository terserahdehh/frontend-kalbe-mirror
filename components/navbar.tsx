"use client"

import Link from "next/link"

type NavbarProps = {
  title: string
}

export function Navbar({ title }: Readonly<NavbarProps>) {
  return (
    <header className="navbar">
      <div className="brand">K-SCAN</div>

      <nav className="navlinks" aria-label="Utama">
        <Link className="navlink" href="/#/">Beranda</Link>
        <Link className="navlink" href="/#/files">Berkas</Link>
        <Link className="navlink" href="/ocr">Percobaan</Link>
        <Link className="navlink" href="/predict">Prediksi</Link>
        <Link className="navlink" href="/#/chatbot">Chatbot</Link>
        <Link className="navlink navlinkActive" href="/password-reset">
          Pengaturan
        </Link>
      </nav>

      {/* keep <a> here because it's an external action, not routing */}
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
