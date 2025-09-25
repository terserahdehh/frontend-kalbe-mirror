// app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";
import { Inter, Secular_One, Baloo_Bhai_2 } from "next/font/google";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const secularOne = Secular_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-secular-one",
});

const balooBhai2 = Baloo_Bhai_2({
  weight: ["600", "700"],
  subsets: ["latin"],
  variable: "--font-baloo-bhai-2",
});

export const metadata: Metadata = {
  title: "K-SCAN • OCR",
  description: "PDF OCR extraction viewer",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id">
      <body className={`${inter.variable} ${secularOne.variable} ${balooBhai2.variable}`}>
        {children}
      </body>
    </html>
  );
}
