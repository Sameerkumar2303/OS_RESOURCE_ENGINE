import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { HudCylinder, HudRadarPad } from "@/components/HudDecor";
import type { SimStore, Process } from "@/lib/sim-store";

/* ------------------------------------------------------------------ */
/*  Build a deterministic Gantt schedule from current processes       */
/*  - RR : round-robin slices                                         */
/*  - SJF: shortest predicted first, sorted ascending                 */
/*  - PRIO: priority + starvation ordering                            */
/* ------------------------------------------------------------------ */
function buildSchedule(processes: Process[], algo: "RR" | "SJF" | "PRIO") {
  const SLOTS = 24;
  const slots: { id: string; name: string; color: "cyan" | "coral" | "amber" | "violet" }[] = [];

  if (algo === "RR") {
    for (let i = 0; i < SLOTS; i++) {
      const p = processes[i % processes.length];
      if (!p) break;
      slots.push({ id: p.id, name: p.name, color: pickColor(p, i) });
    }
  } else if (algo === "SJF") {
    const sorted = [...processes].sort((a, b) => a.predicted - b.predicted);
    let i = 0;
    sorted.forEach((p) => {
      const len = Math.max(1, Math.round(p.predicted / 8));
      for (let k = 0; k < len && i < SLOTS; k++, i++) {
        slots.push({ id: p.id, name: p.name, color: pickColor(p, i) });
      }
    });
    while (slots.length < SLOTS) {
      const p = processes[slots.length % processes.length];
      slots.push({ id: p.id, name: p.name, color: pickColor(p, slots.length) });
    }
  } else {
    const sorted = [...processes].sort(
      (a, b) => b.priority + b.starvation * 5 - (a.priority + a.starvation * 5),
    );
    let i = 0;
    sorted.forEach((p) => {
      const len = Math.max(1, Math.round((p.priority + p.starvation * 4) / 2));
      for (let k = 0; k < len && i < SLOTS; k++, i++) {
        slots.push({ id: p.id, name: p.name, color: pickColor(p, i) });
      }
    });
    while (slots.length < SLOTS) {
      const p = processes[0];
      if (!p) break;
      slots.push({ id: p.id, name: p.name, color: "cyan" });
    }
  }
  return slots;
}

function pickColor(p: Process, i: number): "cyan" | "coral" | "amber" | "violet" {
  if (p.starvation > 0.5) return "amber";
  if (p.priority >= 7) return "coral";
  if (i % 3 === 0) return "violet";
  return "cyan";
}

const COLOR_MAP = {
  cyan:   "hsl(var(--hud-cyan))",
  coral:  "hsl(var(--hud-coral))",
  amber:  "hsl(var(--hud-amber))",
  violet: "hsl(var(--hud-violet))",
};

export function VisualizationView({ store }: { store: SimStore }) {
  const { processes, settings, running } = store;
  const [hoverId, setHoverId] = useState<string | null>(null);

  const schedule = useMemo(
    () => buildSchedule(processes, settings.algorithm),
    [processes, settings.algorithm],
  );

  // Group consecutive same-id slots into bars per process row
  const rows = useMemo(() => {
    const byProc = new Map<string, { start: number; len: number; color: string }[]>();
    processes.forEach((p) => byProc.set(p.id, []));
    schedule.forEach((slot, idx) => {
      const arr = byProc.get(slot.id) ?? [];
      const last = arr[arr.length - 1];
      if (last && last.start + last.len === idx) {
        last.len += 1;
      } else {
        arr.push({ start: idx, len: 1, color: COLOR_MAP[slot.color] });
      }
      byProc.set(slot.id, arr);
    });
    return Array.from(byProc.entries()).map(([id, bars]) => {
      const proc = processes.find((p) => p.id === id)!;
      return { proc, bars };
    });
  }, [schedule, processes]);

  const activeId = hoverId ?? running?.id ?? null;

  return (
    <div className="space-y-6">
      {/* Algorithm + legend bar */}
      <div className="surface px-5 py-4 flex items-center justify-between flex-wrap gap-3">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium">Visualizing:</span>
          <select
            value={settings.algorithm}
            onChange={(e) => store.updateSettings({ algorithm: e.target.value as any })}
            className="h-8 px-2 rounded-md bg-[hsl(var(--input))] border border-border text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            <option value="RR">Round Robin</option>
            <option value="SJF">Shortest Job First</option>
            <option value="PRIO">Priority + Aging</option>
          </select>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <Legend color={COLOR_MAP.cyan}   label="Normal" />
          <Legend color={COLOR_MAP.coral}  label="High priority" />
          <Legend color={COLOR_MAP.amber}  label="Starving" />
          <Legend color={COLOR_MAP.violet} label="Background" />
        </div>
      </div>

      {/* Gantt */}
      <section className="surface p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="section-title">Gantt Schedule</div>
            <div className="section-sub">Time slices allocated by the scheduler — hover a process for details</div>
          </div>
          <div className="text-xs text-muted-foreground readout">24 quanta</div>
        </div>

        <div className="space-y-1.5">
          {rows.map(({ proc, bars }) => {
            const isActive = activeId === proc.id;
            return (
              <div
                key={proc.id}
                className={cn(
                  "grid grid-cols-12 items-center gap-3 py-1.5 px-2 rounded-md transition-colors",
                  isActive && "bg-[hsl(var(--surface-hover))]",
                )}
                onMouseEnter={() => setHoverId(proc.id)}
                onMouseLeave={() => setHoverId(null)}
              >
                <div className="col-span-3 flex items-center gap-2 min-w-0">
                  <span className="readout text-[10px] text-muted-foreground w-9">{proc.id}</span>
                  <span className="text-sm truncate">{proc.name}</span>
                </div>
                <div className="col-span-8 relative h-7 bg-[hsl(var(--surface-3))] rounded-md overflow-hidden">
                  {/* tick markers */}
                  <div className="absolute inset-0 grid" style={{ gridTemplateColumns: "repeat(24, 1fr)" }}>
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div key={i} className="border-r border-border/40 last:border-r-0" />
                    ))}
                  </div>
                  {/* bars */}
                  {bars.map((b, i) => (
                    <div
                      key={i}
                      className="absolute top-1 bottom-1 rounded-sm transition-opacity"
                      style={{
                        left: `${(b.start / 24) * 100}%`,
                        width: `${(b.len / 24) * 100}%`,
                        background: `linear-gradient(180deg, ${b.color}, ${b.color}AA)`,
                        boxShadow: isActive ? `0 0 10px ${b.color}AA` : `0 0 4px ${b.color}55`,
                        opacity: isActive ? 1 : 0.85,
                      }}
                      title={`${proc.name} · slot ${b.start + 1}–${b.start + b.len}`}
                    />
                  ))}
                </div>
                <div className="col-span-1 text-right readout text-xs text-muted-foreground">
                  {bars.reduce((a, b) => a + b.len, 0)}q
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-3 grid grid-cols-12 gap-3 text-[10px] text-muted-foreground readout px-2">
          <div className="col-span-3">Process</div>
          <div className="col-span-8 grid" style={{ gridTemplateColumns: "repeat(24, 1fr)" }}>
            {Array.from({ length: 24 }).map((_, i) => (
              <span key={i} className="text-center">{i % 4 === 0 ? `t${i}` : ""}</span>
            ))}
          </div>
          <div className="col-span-1 text-right">total</div>
        </div>
      </section>

      {/* 3D viz */}
      <section className="hud-glass p-5">
        <div className="flex items-center justify-between mb-2">
          <div>
            <div className="section-title">3D Process View</div>
            <div className="section-sub">Bar height = CPU usage. Color = scheduling priority class.</div>
          </div>
          {running && (
            <div className="pill pill-info">
              <span className="status-dot" /> Running: <span className="readout ml-1">{running.name}</span>
            </div>
          )}
        </div>

        <div className="mt-2">
          <HudRadarPad>
            <div className="flex items-end justify-around h-full pb-12 px-4">
              {processes.map((p) => {
                const h = Math.max(40, p.cpu * 2.4);
                const color: "cyan" | "coral" | "amber" =
                  p.starvation > 0.5 ? "amber" : p.priority >= 7 ? "coral" : "cyan";
                const isActive = activeId === p.id;
                return (
                  <div
                    key={p.id}
                    className="relative cursor-pointer transition-transform"
                    style={{ transform: isActive ? "translateY(-6px)" : undefined }}
                    onMouseEnter={() => setHoverId(p.id)}
                    onMouseLeave={() => setHoverId(null)}
                  >
                    <HudCylinder height={h} width={36} color={color} active={isActive} label={p.id} />
                    {isActive && (
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 whitespace-nowrap z-20 px-2.5 py-1.5 text-[11px] surface-2 readout">
                        <div className="font-medium">{p.name}</div>
                        <div className="text-muted-foreground">{p.cpu}% CPU · P{p.priority}</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </HudRadarPad>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-3 text-xs">
          <Hint label="X axis" desc="Process identity" />
          <Hint label="Y axis" desc="CPU utilization %" />
          <Hint label="Color"  desc="Priority class / starvation" />
        </div>
      </section>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-muted-foreground">
      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: color, boxShadow: `0 0 6px ${color}88` }} />
      {label}
    </span>
  );
}

function Hint({ label, desc }: { label: string; desc: string }) {
  return (
    <div className="surface-2 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="text-sm">{desc}</div>
    </div>
  );
}
