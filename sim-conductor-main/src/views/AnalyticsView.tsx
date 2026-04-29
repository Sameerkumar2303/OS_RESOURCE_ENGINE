import { useMemo } from "react";
import { Sparkline } from "@/components/ui-kit/KpiCard";
import { cn } from "@/lib/utils";
import type { SimStore } from "@/lib/sim-store";

export function AnalyticsView({ store }: { store: SimStore }) {
  const { processes, metrics, cpuHistory, memHistory, fairnessHistory } = store;

  const starvationHistory = useMemo(
    () => Array.from({ length: 40 }, (_, i) => Math.max(0, Math.sin(i * 0.4) * 30 + 30 + (metrics.starving * 8))),
    [metrics.starving],
  );

  const maxErr = Math.max(...processes.map((p) => Math.abs(p.cpu - p.predicted)), 1);

  return (
    <div className="space-y-6">
      {/* Top row: 2 large charts */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="CPU Utilization"
          subtitle="Average load across all processes (last 40 ticks)"
          value={`${metrics.cpuAvg.toFixed(1)}%`}
        >
          <Sparkline values={cpuHistory} color="primary" height={160} />
          <ChartAxis labels={["−40s", "−30s", "−20s", "−10s", "now"]} />
        </ChartCard>

        <ChartCard
          title="Memory Pressure"
          subtitle="Aggregate memory demand"
          value={`${(metrics.memTotal / 1024).toFixed(2)} GB`}
        >
          <Sparkline values={memHistory} color="info" height={160} />
          <ChartAxis labels={["−40s", "−30s", "−20s", "−10s", "now"]} />
        </ChartCard>
      </section>

      {/* Middle row */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <ChartCard
          title="Fairness Trend"
          subtitle="Jain's index — closer to 1.0 means fairer CPU sharing"
          value={metrics.fairness.toFixed(3)}
        >
          <Sparkline values={fairnessHistory.map((v) => v * 100)} color="amber" height={160} />
          <ChartAxis labels={["unfair", "", "", "", "fair"]} />
        </ChartCard>

        <ChartCard
          title="Starvation Risk"
          subtitle={`${metrics.starving} process${metrics.starving === 1 ? "" : "es"} above threshold`}
          value={`${metrics.starving}`}
        >
          <Sparkline values={starvationHistory} color="coral" height={160} />
          <ChartAxis labels={["−40s", "−30s", "−20s", "−10s", "now"]} />
        </ChartCard>
      </section>

      {/* Bottom: prediction error per process */}
      <section className="surface p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="section-title">Prediction Error per Process</div>
            <div className="section-sub">|predicted CPU − actual CPU|. Lower = scheduler is well-tuned.</div>
          </div>
          <span className="pill pill-info readout">Accuracy {metrics.accuracy.toFixed(1)}%</span>
        </div>
        <div className="space-y-2.5">
          {processes.map((p) => {
            const err = Math.abs(p.cpu - p.predicted);
            const w = (err / maxErr) * 100;
            const tone = err > 15 ? "warn" : err > 8 ? "info" : "ok";
            return (
              <div key={p.id} className="grid grid-cols-12 items-center gap-3 text-sm">
                <div className="col-span-2 readout text-xs text-muted-foreground">{p.id}</div>
                <div className="col-span-3 truncate">{p.name}</div>
                <div className="col-span-5 h-2 bg-[hsl(var(--surface-3))] rounded-full overflow-hidden">
                  <div
                    className={cn(
                      "h-full rounded-full transition-all duration-500",
                      tone === "ok"   && "bg-[hsl(var(--status-ok))]",
                      tone === "info" && "bg-[hsl(var(--status-info))]",
                      tone === "warn" && "bg-[hsl(var(--status-warn))]",
                    )}
                    style={{ width: `${w}%` }}
                  />
                </div>
                <div className="col-span-2 text-right readout text-xs text-muted-foreground">
                  ±{err}% <span className="opacity-50">/ pred {p.predicted}%</span>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function ChartCard({
  title, subtitle, value, children,
}: {
  title: string; subtitle: string; value: string; children: React.ReactNode;
}) {
  return (
    <div className="surface p-5">
      <div className="flex items-start justify-between mb-3">
        <div>
          <div className="section-title">{title}</div>
          <div className="section-sub">{subtitle}</div>
        </div>
        <div className="readout text-2xl font-semibold">{value}</div>
      </div>
      {children}
    </div>
  );
}

function ChartAxis({ labels }: { labels: string[] }) {
  return (
    <div className="flex justify-between mt-2 text-[10px] text-muted-foreground readout">
      {labels.map((l, i) => <span key={i}>{l}</span>)}
    </div>
  );
}
