import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ViChat SuperAdmin — Bảng Điều Hành Cao Cấp',
  description: 'Nền tảng quản trị dành riêng cho Nhà sáng lập và Đội ngũ phát triển ViChat Omnichannel SaaS',
  icons: {
    icon: '/images/logo-vichat-Photoroom.png',
    shortcut: '/images/logo-vichat-Photoroom.png',
    apple: '/images/logo-vichat-Photoroom.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="vi" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <link rel="icon" href="/images/logo-vichat-Photoroom.png" type="image/png" />
        <link rel="shortcut icon" href="/images/logo-vichat-Photoroom.png" type="image/png" />
        <link rel="apple-touch-icon" href="/images/logo-vichat-Photoroom.png" />
        <script
          dangerouslySetInnerHTML={{
            __html: `(function() {
              try {
                var theme = localStorage.getItem('admin_theme');
                if (theme === 'dark') {
                  document.documentElement.classList.add('dark');
                } else {
                  document.documentElement.classList.remove('dark');
                }
              } catch (e) {}
            })()`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100">
        {children}
      </body>
    </html>
  );
}
