import React, { useId } from "react";

export interface AreaSeries {
  name: string;
  values: number[];
  color: string;
}

const W = 600;
const H = 190;
const PAD_TOP = 14;
const PAD_BOTTOM = 8;

function buildPath(values: number[], max: number): { line: string; area: string } {
  const n = values.length;
  if (n === 0) return { line: "", area: "" };
  const stepX = n > 1 ? W / (n - 1) : W;
  const pts = values.map((v, i) => ({
    x: i * stepX,
    y: H - PAD_BOTTOM - (v / max) * (H - PAD_TOP - PAD_BOTTOM),
  }));
  let line = `M ${pts[0].x},${pts[0].y}`;
  for (let i = 1; i < pts.length; i++) {
    const midX = (pts[i - 1].x + pts[i].x) / 2;
    line += ` C ${midX},${pts[i - 1].y} ${midX},${pts[i].y} ${pts[i].x},${pts[i].y}`;
  }
  const area = `${line} L ${pts[pts.length - 1].x},${H} L ${pts[0].x},${H} Z`;
  return { line, area };
}

export const AreaChart: React.FC<{ labels: string[]; series: AreaSeries[] }> = ({ labels, series }) => {
  const gid = useId().replace(/:/g, "");
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  const total = series[0]?.values.reduce((a, b) => a + b, 0) ?? 0;

  return (
    <figure className="m-0">
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          preserveAspectRatio="none"
          className="h-48 w-full overflow-visible"
          role="img"
          aria-label={`Requests per day: ${series.map((s) => `${s.name} ${s.values.join(", ")}`).join("; ")}`}
        >
          <defs>
            {series.map((s, i) => (
              <linearGradient key={s.name} id={`${gid}-${i}`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor={s.color} stopOpacity="0.28" />
                <stop offset="100%" stopColor={s.color} stopOpacity="0" />
              </linearGradient>
            ))}
          </defs>
          {[0, 1, 2, 3].map((i) => {
            const y = PAD_TOP + ((H - PAD_TOP - PAD_BOTTOM) / 3) * i;
            return <line key={i} x1={0} x2={W} y1={y} y2={y} stroke="#e6ebf2" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />;
          })}
          {series.map((s, i) => {
            const { line, area } = buildPath(s.values, max);
            return (
              <g key={s.name}>
                <path d={area} fill={`url(#${gid}-${i})`} />
                <path d={line} fill="none" stroke={s.color} strokeWidth={2.25} strokeLinecap="round" vectorEffect="non-scaling-stroke" />
              </g>
            );
          })}
        </svg>
        {total === 0 && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-ink-muted">
            No requests in the last 7 days
          </div>
        )}
      </div>
      <figcaption className="mt-2 flex justify-between text-[11px] font-medium text-ink-muted">
        {labels.map((l, i) => (
          <span key={`${l}-${i}`}>{l}</span>
        ))}
      </figcaption>
    </figure>
  );
};

const DONUT_COLORS = ["#635bdb", "#0ea5e9", "#10b981", "#f59e0b", "#f43f5e", "#94a3b8"];

export const Donut: React.FC<{ data: Array<[string, number]>; centerLabel: string }> = ({ data, centerLabel }) => {
  const total = data.reduce((a, [, v]) => a + v, 0);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative h-36 w-36 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" role="img" aria-label="Entity type distribution">
          <circle cx="50" cy="50" r={radius} fill="none" stroke="#eef1f6" strokeWidth="11" />
          {total > 0 &&
            data.map(([name, value], i) => {
              const len = (value / total) * circumference;
              const el = (
                <circle
                  key={name}
                  cx="50"
                  cy="50"
                  r={radius}
                  fill="none"
                  stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                  strokeWidth="11"
                  strokeDasharray={`${Math.max(len - 1.5, 0)} ${circumference}`}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                />
              );
              offset += len;
              return el;
            })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-semibold tabular-nums text-ink">{total}</span>
          <span className="text-[10px] font-medium uppercase tracking-wide text-ink-muted">{centerLabel}</span>
        </div>
      </div>
      <ul className="w-full min-w-0 flex-1 space-y-2">
        {data.map(([name, value], i) => (
          <li key={name} className="flex items-center gap-2 text-xs">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: DONUT_COLORS[i % DONUT_COLORS.length] }} />
            <span className="min-w-0 flex-1 truncate font-medium text-ink-soft">{name}</span>
            <span className="tabular-nums font-semibold text-ink">{value}</span>
            <span className="w-9 text-right tabular-nums text-ink-muted">
              {total ? Math.round((value / total) * 100) : 0}%
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};
