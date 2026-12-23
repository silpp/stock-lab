import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stock Lab",
  description: "เว็บฝึกทำ: กำไรสุทธิ 5 ปีของ CPALL, MINT และ BDMS",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th">
      <body>{children}</body>
    </html>
  );
}
