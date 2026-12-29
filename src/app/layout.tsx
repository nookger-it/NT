import type { Metadata, Viewport } from "next";
import {
  IBM_Plex_Sans_Thai,
  Kanit,
  Plus_Jakarta_Sans,
  Prompt,
  Sarabun,
} from "next/font/google";
import "./globals.css";

const plexThai = IBM_Plex_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-thai",
});

const sarabun = Sarabun({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sarabun",
});

const prompt = Prompt({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-prompt",
});

const kanit = Kanit({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-kanit",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-latin",
});

export const metadata: Metadata = {
  title: "BizDeck Studio — AI Business Presentation & PPTX Editor",
  description:
    "สร้างและออกแบบสไลด์นำเสนองานทางธุรกิจด้วย AI พร้อมตัวแก้ไขลากวางแบบอิสระ คลังไอคอน เจนภาพ AI และส่งออกไฟล์ PowerPoint (.pptx) แท้",
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "BizDeck Studio",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="th"
      className={`${plexThai.variable} ${sarabun.variable} ${prompt.variable} ${kanit.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="flex h-[100dvh] flex-col overflow-hidden bg-slate-100 text-slate-900">
        {children}
      </body>
    </html>
  );
}
