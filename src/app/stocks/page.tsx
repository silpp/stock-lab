import { redirect } from "next/navigation";
import { getAllFinancials } from "@/lib/financials";

/** แท็บ "หุ้นรายตัว" เปิดหุ้นตัวแรกในฐานข้อมูล */
export default async function StocksPage() {
  const [first] = await getAllFinancials();
  redirect(first ? `/stocks/${first.symbol.toLowerCase()}` : "/");
}
