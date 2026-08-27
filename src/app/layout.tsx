import type { Metadata } from "next";

import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "读懂 DeerFlow · DeerFlow Book",
    template: "%s · DeerFlow Book",
  },
  description: "沿真实源码读懂 DeerFlow 2.0 的 Super Agent Harness。",
};

const themeBootstrap = `
  document.documentElement.classList.remove("no-js");
  try {
    const stored = localStorage.getItem("deerflow-book-theme");
    const theme = stored === "dark" || stored === "light"
      ? stored
      : matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
    document.documentElement.dataset.bookTheme = theme;
  } catch {}
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html className="no-js" data-scroll-behavior="smooth" lang="zh-CN" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeBootstrap }} />
      </head>
      <body>
        <div className="deer-book">{children}</div>
      </body>
    </html>
  );
}
