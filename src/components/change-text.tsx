import type { Change, Kind } from "@/lib/change";
import { formatChange } from "@/lib/format";

/** การเปลี่ยนแปลงพร้อมสี: เพิ่ม = น้ำเงิน ลด = แดง (ไม่ได้แปลว่าดีหรือแย่) */
export function ChangeText({ change, kind }: { change: Change; kind: Kind }) {
  return <span className={change.direction}>{formatChange(change, kind)}</span>;
}
