import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider } from "@/contexts/ThemeContext";

export const dynamic = "force-static";

export const metadata: Metadata = {
  title: "Orethia Docs",
  description: "The official documentation for Orethia.",
  icons: {
    icon: "/Logo_O_orethia.svg",
  },
  robots: {
    index: false,
    follow: false,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

import { GoogleTranslate } from "@/components/docs/GoogleTranslate";

const themeScript = `
  (function() {
    try {
      const stored = localStorage.getItem('theme');
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      const theme = stored || (prefersDark ? 'dark' : 'light');
      document.documentElement.setAttribute('data-theme', theme);
    } catch (e) {}
  })();
`;

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <style dangerouslySetInnerHTML={{
          __html: `
          .goog-te-banner-frame.skiptranslate, .goog-te-gadget-icon { display: none !important; }
          body { top: 0px !important; }
          .goog-te-menu-value { display: none !important; }
          #google_translate_element { display: none !important; }
          .skiptranslate iframe { display: none !important; }
          .goog-tooltip { display: none !important; }
          .goog-tooltip:hover { display: none !important; }
          .goog-text-highlight { background-color: transparent !important; box-shadow: none !important; }
          `}} />
      </head>
      <body className="antialiased">
        <GoogleTranslate />
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
