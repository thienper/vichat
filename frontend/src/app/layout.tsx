import type { Metadata } from "next";
import { Be_Vietnam_Pro, Plus_Jakarta_Sans, Geist } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { SmoothScrollProvider } from "@/components/providers/SmoothScrollProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import TopHeaderBanner from "@/components/banners/TopHeaderBanner";
import PopupModalBanner from "@/components/banners/PopupModalBanner";
import DemoBookingModal from "@/components/landing/DemoBookingModal";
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
  icons: {
    icon: "/images/logo-vichat-Photoroom.png",
    shortcut: "/images/logo-vichat-Photoroom.png",
    apple: "/images/logo-vichat-Photoroom.png",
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
        <link rel="icon" href="/images/logo-vichat-Photoroom.png" type="image/png" />
        <link rel="apple-touch-icon" href="/images/logo-vichat-Photoroom.png" />
        <script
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
      </head>
      <body className="bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 antialiased selection:bg-primary/20 selection:text-primary transition-colors duration-200 font-sans flex flex-col min-h-screen">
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
      </body>
    </html>
  );
}

