import type { Metadata } from "next";
import { PwaSetup } from "@/components/PwaSetup";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "My Media Universe",
    template: "%s · My Media Universe",
  },
  description:
    "A personal entertainment database for the games, films, series, books, music and collectibles you love.",
  applicationName: "My Media Universe",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Media Universe",
    statusBarStyle: "black",
  },
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Sora:wght@500;600;700&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#070910" />
        <meta name="color-scheme" content="dark" />
      </head>
      <body>
        {children}
        <PwaSetup />
      </body>
    </html>
  );
}
