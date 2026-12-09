import type { Metadata, Viewport } from "next";
import { Oswald } from "next/font/google";
import "./globals.css";

// 숫자·영문 제목용 글꼴 (빌드할 때 내려받아 사이트에 함께 넣으므로 외부 요청이 없습니다)
const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: {
    default: "대경 대학 축구리그",
    template: "%s | 대경 대학 축구리그",
  },
  description: "대구·경산권 대학생 아마추어 축구 리그 공식 사이트",
};

export const viewport: Viewport = {
  themeColor: "#0D0F0E",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ko" className={`${oswald.variable} h-full`}>
      <head>
        {/* 한글 본문 글꼴 Pretendard */}
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css"
        />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
