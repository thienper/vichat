import type { Metadata } from "next";
import { Be_Vietnam_Pro, Plus_Jakarta_Sans, Geist } from "next/font/google";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { ToastProvider } from "@/components/providers/ToastProvider";
import { TooltipProvider } from "@/components/ui/tooltip";
import "./globals.css";
import { cn } from "@/lib/utils";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

const plusJakartaSans = Plus_Jakarta_Sans({
  weight: ["400", "500", "600", "700", "800"],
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
    <html lang="vi" className={cn(plusJakartaSans.variable, "font-sans", geist.variable)} suppressHydrationWarning>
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
      <body className={`${geist.className} bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-200`}>
        <ThemeProvider>
          <TooltipProvider delayDuration={200}>
            {children}
            <ToastProvider />
          </TooltipProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
