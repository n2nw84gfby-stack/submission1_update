import type { Metadata } from "next";
import "./globals.css";

// 使用系统字体，避免依赖 Google Fonts（外网）
// 如需自定义字体，可以：
// 1. 使用 next/font/local 加载本地字体文件
// 2. 或在 globals.css 中定义 @font-face

export const metadata: Metadata = {
  title: "AI Summary App",
  description: "Intelligent document summarization and content extraction tool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
