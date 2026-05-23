interface Segment {
  value: number;
  color: string;
  label: string;
}

interface Props {
  segments: Segment[];
  total: number;
  centerLabel: string;
  size?: number;
}

export default function DonutChart({ segments, total, centerLabel, size = 180 }: Props) {
  const radius = 70;
  const C = 2 * Math.PI * radius;
  const cx = size / 2;
  const cy = size / 2;

  let offset = 0;
  const paths = segments.map((seg, i) => {
    const pct = total > 0 ? seg.value / total : 0;
    const dash = pct * C;
    const gap = C - dash;
    const el = (
      <circle
        key={i}
        cx={cx} cy={cy} r={radius}
        fill="none"
        stroke={seg.color}
        strokeWidth={22}
        strokeDasharray={`${dash} ${gap}`}
        strokeDashoffset={-offset}
        transform={`rotate(-90 ${cx} ${cy})`}
        strokeLinecap="butt"
      />
    );
    offset += dash;
    return el;
  });

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={cx} cy={cy} r={radius} fill="none" stroke="#1e2a3a" strokeWidth={22} />
        {paths}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <div className="text-2xl font-black text-white">{total.toFixed(0)}</div>
        <div className="text-xs text-[#aaa]">{centerLabel}</div>
      </div>
    </div>
  );
}
