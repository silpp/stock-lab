import type { Unit } from "@/lib/units";

type Point = { label: string; value: number };
type Props = {
  title: string;
  periods: string[];
  values: (number | null)[];
  unit: Unit | "%";
};

const WIDTH = 480;
const HEIGHT = 200;
const SIDE = 16;
const TOP = 24;
const BOTTOM = 28;

/** กราฟแท่งรายไตรมาส ค่าติดลบจะเป็นสีแดงใต้เส้นศูนย์ */
export function QuarterlyChart({ title, periods, values: data, unit }: Props) {
  const label = unit === "%" ? "%" : unit.label;
  const divisor = unit === "%" ? 1 : unit.divisor;

  // ข้ามไตรมาสที่ไม่มีตัวเลข
  const points: Point[] = periods.flatMap((period, i) => {
    const value = data[i];
    return value === null ? [] : [{ label: period, value: value / divisor }];
  });
  if (points.length === 0) return null;

  const number = new Intl.NumberFormat("th-TH", {
    maximumFractionDigits: unit === "%" ? 1 : 0,
    signDisplay: "negative",
  });

  const values = points.map((point) => point.value);
  const max = Math.max(0, ...values);
  const min = Math.min(0, ...values);
  const range = max - min || 1;
  const y = (value: number) =>
    TOP + ((max - value) / range) * (HEIGHT - TOP - BOTTOM);

  const slot = (WIDTH - SIDE * 2) / points.length;
  const barWidth = Math.min(24, slot * 0.7);
  const last = points.length - 1;

  return (
    <figure>
      <figcaption className="font-semibold">
        {title} ({label})
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="mt-2 w-full"
        role="img"
        aria-label={title}
      >
        {points.map((point, i) => {
          const x = SIDE + i * slot + slot / 2;
          const top = y(Math.max(point.value, 0));
          const height = Math.abs(y(point.value) - y(0));
          const color =
            point.value < 0
              ? "fill-[#ec4647] dark:fill-[#eb6263]"
              : "fill-[#257de0] dark:fill-[#338ced]";
          return (
            <g key={point.label}>
              <title>{`${point.label}: ${number.format(point.value)} ${label}`}</title>
              {/* พื้นที่โปร่งใสเต็มความสูง ให้ชี้เมาส์ง่ายขึ้น */}
              <rect x={SIDE + i * slot} y={0} width={slot} height={HEIGHT} fill="transparent" />
              <rect x={x - barWidth / 2} y={top} width={barWidth} height={height} rx={2} className={color} />
              {(last - i) % 4 === 0 && (
                <text x={x} y={HEIGHT - 8} textAnchor="middle" fontSize={12} className="fill-zinc-600 dark:fill-zinc-400">
                  {point.label}
                </text>
              )}
              {i === last && (
                <text x={WIDTH} y={top - 8} textAnchor="end" fontSize={13} className="fill-current">
                  {number.format(point.value)}
                </text>
              )}
            </g>
          );
        })}
        <line x1={0} x2={WIDTH} y1={y(0)} y2={y(0)} className="stroke-zinc-400 dark:stroke-zinc-600" />
      </svg>
    </figure>
  );
}
