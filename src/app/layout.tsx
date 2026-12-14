import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ColdPulse HK · 香港降溫預報・冷鋒追蹤",
  description:
    "冷鋒幾時到？香港天文台 9 日預報、全港 27 個氣象站實時氣溫、風寒體感、分區溫差同洋蔥式穿衣指南，一頁睇齊。",
  applicationName: "ColdPulse HK",
  keywords: ["香港天文台", "冷鋒", "降溫", "天氣預報", "風寒指數", "寒冷天氣警告", "Hong Kong weather", "cold front"],
  authors: [{ name: "Jacky", url: "https://jackyson.great-site.net/" }],
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "ColdPulse HK · 香港降溫預報・冷鋒追蹤",
    description: "冷鋒抵港倒數、9 日氣溫斷崖、全港 27 站實時溫差同風寒體感。",
    type: "website",
    locale: "zh_HK",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#04080f",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-Hant-HK">
      <head>
        <link rel="preload" href="/fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
      </head>
      <body>{children}</body>
    </html>
  );
}
