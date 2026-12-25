"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  ["/", "ภาพรวม"],
  ["/quarterly", "ผลประกอบการรายไตรมาส"],
  ["/stocks", "หุ้นรายตัว"],
  ["/screener", "คัดกรองหุ้น"],
];

export function SiteTabs() {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="หน้าหลัก">
      {TABS.map(([href, name]) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            {name}
          </Link>
        );
      })}
    </nav>
  );
}
