import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VieChat — Unified Inbox & AI Sales Assistant",
  description: "Nền tảng SaaS hợp nhất đa kênh chat tích hợp AI tư vấn tự động cho doanh nghiệp Việt Nam",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}
