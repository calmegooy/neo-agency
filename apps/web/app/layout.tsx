import type { Metadata, Viewport } from "next";
import "@fontsource-variable/inter/index.css";
import "./globals.css";
import "./editorial.css";
import "./foundation.css";

export const metadata: Metadata = {
  title: "Neo Agency — Company Profile & Konsultasi Kesehatan Karyawan",
  description:
    "Neo Agency menyediakan informasi dan layanan konsultasi program asuransi kesehatan karyawan untuk perusahaan.",
  icons: { icon: "/favicon.png", apple: "/favicon.png" },
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
