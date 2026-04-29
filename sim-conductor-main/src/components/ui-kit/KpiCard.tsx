import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Sparkline — pure SVG, no deps                                     */
/* ------------------------------------------------------------------ */
export function Sparkline({
  values,
  color = "primary",
  height = 40,
  fill = true,
  className,
}: {
  values: number[];
  color?: "primary" | "coral" | "amber" | "info";
  height?: number;
  fill?: boolean;
  className?: string;
}) {
  if (!values.length) return null;
  const w = 100;
  const h = height;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const range = max - min || 1;
  const step = w / (values.length - 1 || 1);
  const pts = values.map((v, i) => {
    const x = i * step;
    const y = h - ((v - min) / range) * (h - 4) - 2;
    return [x, y] as const;
  });
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(2)},${y.toFixed(2)}`).join(" ");
  const area = `${d} L${w},${h} L0,${h} Z`;
  const stroke =
    color === "coral" ? "hsl(var(--hud-coral))" :
    color === "amber" ? "hsl(var(--hud-amber))" :
    color === "info"  ? "hsl(var(--status-info))" :
                        "hsl(var(--primary))";
  const id = `spark-${color}`;
  return (
    <svg viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none" className={cn("w-full block", className)} style={{ height }}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%"   stopColor={stroke} stopOpacity="0.35" />
          <stop offset="100%" stopColor={stroke} stopOpacity="0" />
        </linearGradient>
      </defs>
      {fill && <path d={area} fill={`url(#${id})`} />}
      <path d={d} fill="none" stroke={stroke} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  KPI Card — the headline metric tile                               */
/* ------------------------------------------------------------------ */
export function KpiCard({
  label,
  value,
  unit,
  hint,
  delta,
  trend,
  color = "primary",
  tooltip,
}: {
  label: string;
  value: string | number;
  unit?: string;
  hint?: string;
  delta?: { value: string; tone: "ok" | "warn" | "bad" | "info" };
  trend?: number[];
  color?: "primary" | "coral" | "amber" | "info";
  tooltip?: string;
}) {
  return (
    <div className="surface surface-hover p-4 group" title={tooltip}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium text-muted-foreground">{label}</div>
        {delta && (
          <span className={cn(
            "pill",
            delta.tone === "ok"   && "pill-ok",
            delta.tone === "warn" && "pill-warn",
            delta.tone === "bad"  && "pill-bad",
            delta.tone === "info" && "pill-info",
          )}>
            {delta.value}
          </span>
        )}
      </div>
      <div className="mt-2 flex items-baseline gap-1">
        <div className="readout text-3xl font-semibold text-foreground">{value}</div>
        {unit && <div className="text-sm text-muted-foreground">{unit}</div>}
      </div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
      {trend && trend.length > 0 && (
        <div className="mt-3 -mx-1">
          <Sparkline values={trend} color={color} height={36} />
        </div>
      )}
    </div>
  );
}
