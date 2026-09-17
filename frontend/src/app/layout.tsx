import type { Metadata } from "next";
import { Be_Vietnam_Pro, Plus_Jakarta_Sans, Geist } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import TopHeaderBanner from "@/components/banners/TopHeaderBanner";
import PopupModalBanner from "@/components/banners/PopupModalBanner";
import DemoBookingModal from "@/components/landing/DemoBookingModal";
import Script from "next/script";
import { PwaProvider } from "@/components/providers/PwaProvider";
import "./globals.css";
import { cn } from "@/lib/utils";

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["300", "400", "500", "600", "700", "800"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-sans",
  display: "swap",
});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["500", "600", "700", "800"],
  subsets: ["vietnamese", "latin"],
  variable: "--font-heading",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ViChat — Unified Inbox & AI Sales Assistant",
  description: "Nền tảng SaaS hợp nhất đa kênh chat tích hợp AI tư vấn tự động cho doanh nghiệp Việt Nam",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "ViChat",
  },
  icons: {
    icon: [
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
      { url: "/images/logo-vichat-Photoroom.png" },
    ],
    shortcut: "/icons/icon-192x192.png",
    apple: [
      { url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" },
      { url: "/icons/icon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={cn(beVietnamPro.variable, plusJakartaSans.variable, "font-sans")} suppressHydrationWarning>
      <head>
        <meta name="application-name" content="ViChat" />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="default" />
        <meta name="apple-mobile-web-app-title" content="ViChat" />
        <meta name="format-detection" content="telephone=no" />
        <meta name="mobile-web-app-capable" content="yes" />
        <meta name="theme-color" content="#2563eb" />
        <link rel="icon" href="/icons/icon-192x192.png" type="image/png" />
        <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
        <link rel="apple-touch-icon" sizes="180x180" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" sizes="192x192" href="/icons/icon-192x192.png" />
        <link rel="apple-touch-icon" sizes="512x512" href="/icons/icon-512x512.png" />
        <link rel="apple-touch-icon-precomposed" href="/apple-touch-icon-precomposed.png" />
      </head>
      <body className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-primary/20 selection:text-primary transition-colors duration-200 font-sans flex flex-col min-h-screen">
        <Script
          id="vichat-theme-init"
          strategy="beforeInteractive"
          dangerouslySetInnerHTML={{
            __html: `
              try {
                var t = localStorage.getItem('vichat_theme');
                var s = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (t === 'dark' || (!t && s)) {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            `,
          }}
        />
        <PwaProvider>
          <TopHeaderBanner />
          <ThemeProvider>
            <TooltipProvider delayDuration={200}>
              <SmoothScrollProvider>
                {children}
                <ToastProvider />
                <PopupModalBanner />
                <DemoBookingModal />
              </SmoothScrollProvider>
            </TooltipProvider>
          </ThemeProvider>
        </PwaProvider>
      </body>
    </html>
  );
}

