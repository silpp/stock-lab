import type { Metadata } from "next";
import { Suspense } from "react";
import { SiteTabs } from "@/components/site-tabs";
import "./globals.css";

export const metadata: Metadata = {
  title: "Stock Lab",
  description: "เว็บฝึกทำ: งบการเงินรายไตรมาสของ CPALL, MINT และ BDMS",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th">
      <body>
        <p className="brand">Stock Lab</p>
        <Suspense fallback={<nav className="tabs" />}>
          <SiteTabs />
        </Suspense>
        <main>{children}</main>
        <footer>
          ที่มา: งบการเงินรวมและประกาศเงินปันผลที่บริษัทเปิดเผย (ไตรมาส 4 = ทั้งปีลบสามไตรมาสแรก) ·
          ทำเพื่อการเรียนรู้ ไม่ใช่คำแนะนำการลงทุน
        </footer>
      </body>
    </html>
  );
}
