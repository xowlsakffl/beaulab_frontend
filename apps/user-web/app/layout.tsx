import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { SiteVisitTracker } from "../components/SiteVisitTracker";

export const metadata: Metadata = {
  title: "뷰랩",
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="ko">
      <body><SiteVisitTracker />{children}</body>
    </html>
  );
}
