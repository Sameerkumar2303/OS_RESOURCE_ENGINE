import { useState } from "react";
import { Play, Pause, Plus, Gauge, Activity, Users, Clock, Trash2 } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { KpiCard } from "@/components/ui-kit/KpiCard";
import type { SimStore } from "@/lib/sim-store";

export function DashboardView({ store }: { store: SimStore }) {
  const { processes, settings, metrics, running, cpuHistory, memHistory, fairnessHistory, addProcess, removeProcess, updateSettings } = store;

  const [pName, setPName] = useState("");
  const [pCpu, setPCpu] = useState(20);
  const [pMem, setPMem] = useState(512);
  const [pPriority, setPPriority] = useState(5);

  const handleAdd = () => {
    if (!pName.trim()) {
      toast.error("Process name required");
      return;
    }
    const np = addProcess({ name: pName.trim().slice(0, 32), cpu: pCpu, memory: pMem, priority: pPriority });
    toast.success(`Process injected: ${np.name}`);
    setPName("");
  };

  const healthTone =
    metrics.health === "ok" ? "ok" : metrics.health === "warn" ? "warn" : "bad";

  return (
    <TooltipProvider delayDuration={150}>
      <div className="space-y-6">
        {/* KPI row */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <KpiCard
            label="CPU Load"
            value={metrics.cpuAvg.toFixed(1)}
            unit="%"
            hint={`${processes.length} active processes`}
            delta={{ value: metrics.cpuAvg > 70 ? "high" : "normal", tone: metrics.cpuAvg > 70 ? "warn" : "ok" }}
            trend={cpuHistory}
            tooltip="Average CPU utilization across all running processes."
          />
          <KpiCard
            label="Avg Wait Time"
            value={metrics.avgWait}
            unit="ms"
            hint="Lower is better"
            delta={{ value: metrics.avgWait < 200 ? "fast" : "slow", tone: metrics.avgWait < 200 ? "ok" : "warn" }}
            trend={memHistory}
            color="info"
            tooltip="Average time a process waits before getting CPU time."
          />
          <KpiCard
            label="Fairness"
            value={metrics.fairness.toFixed(2)}
            hint="Jain's index — 1.0 is perfect"
            delta={{ value: metrics.fairness > 0.85 ? "fair" : "uneven", tone: metrics.fairness > 0.85 ? "ok" : "warn" }}
            trend={fairnessHistory.map((v) => v * 100)}
            color="amber"
            tooltip="Jain's fairness index. 1.0 means CPU time is shared perfectly equally."
          />
          <KpiCard
            label="Throughput"
            value={metrics.throughput}
            unit="proc/s"
            hint={`Sim speed ${settings.speed}%`}
            delta={{ value: "live", tone: "info" }}
            trend={cpuHistory.map((v) => v * 0.8)}
            color="coral"
            tooltip="Estimated process completions per second under current load."
          />
        </section>

        {/* Status + quick controls */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {/* System status */}
          <div className="surface p-5 lg:col-span-1">
            <div className="flex items-center justify-between">
              <div>
                <div className="section-title">System Status</div>
                <div className="section-sub">Live health overview</div>
              </div>
              <span className={cn("pill", `pill-${healthTone}`)}>
                {metrics.health === "ok" ? "Healthy" : metrics.health === "warn" ? "Degraded" : "Overloaded"}
              </span>
            </div>

            <div className="mt-5 space-y-3.5">
              <StatRow icon={<Gauge size={14} />} label="Algorithm" value={settings.algorithm === "RR" ? "Round Robin" : settings.algorithm === "SJF" ? "Shortest Job First" : "Priority + Aging"} />
              <StatRow icon={<Activity size={14} />} label="Now Running" value={running?.name ?? "—"} accent />
              <StatRow icon={<Users size={14} />} label="Starving" value={`${metrics.starving} of ${processes.length}`} tone={metrics.starving > 0 ? "warn" : "ok"} />
              <StatRow icon={<Clock size={14} />} label="Accuracy" value={`${metrics.accuracy.toFixed(1)}%`} />
            </div>

            <div className="mt-5 flex items-center gap-2">
              <button
                onClick={() => updateSettings({ running: !settings.running })}
                className={cn(
                  "flex-1 inline-flex items-center justify-center gap-2 h-9 rounded-md text-sm font-medium border transition-colors",
                  settings.running
                    ? "bg-[hsl(var(--surface-hover))] border-border hover:bg-[hsl(var(--surface-3))]"
                    : "bg-primary text-primary-foreground border-primary hover:bg-primary/90",
                )}
              >
                {settings.running ? <><Pause size={14} /> Pause</> : <><Play size={14} /> Resume</>}
              </button>
            </div>
          </div>

          {/* Quick controls */}
          <div className="surface p-5 lg:col-span-2">
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="section-title">Simulation Controls</div>
                <div className="section-sub">Tune the scheduler in real time</div>
              </div>
              <select
                value={settings.algorithm}
                onChange={(e) => updateSettings({ algorithm: e.target.value as any })}
                className="h-8 px-2 rounded-md bg-[hsl(var(--input))] border border-border text-xs focus:outline-none focus:ring-2 focus:ring-ring"
              >
                <option value="RR">Round Robin</option>
                <option value="SJF">Shortest Job First</option>
                <option value="PRIO">Priority + Aging</option>
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <ControlSlider
                label="Speed"
                value={settings.speed}
                onChange={(v) => updateSettings({ speed: v })}
                min={1} max={100} unit="%"
                tooltip="How fast the simulation ticks."
              />
              <ControlSlider
                label="CPU Limit"
                value={settings.cpuLimit}
                onChange={(v) => updateSettings({ cpuLimit: v })}
                min={10} max={100} unit="%"
                tooltip="Cap on total CPU the scheduler can allocate."
              />
              <ControlSlider
                label="Starvation Threshold"
                value={settings.starvationThreshold}
                onChange={(v) => updateSettings({ starvationThreshold: v })}
                min={1} max={100}
                tooltip="When a process's wait exceeds this, it starts aging up."
              />
            </div>

            <div className="mt-5 flex items-center justify-between gap-3 surface-2 px-3 py-2.5">
              <div className="flex items-center gap-2 text-sm">
                <span className="font-medium">Smart Scheduling</span>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="text-muted-foreground text-xs cursor-help">ⓘ</span>
                  </TooltipTrigger>
                  <TooltipContent>Predicts CPU bursts to reduce wait time.</TooltipContent>
                </Tooltip>
              </div>
              <Switch
                checked={settings.smartScheduling}
                onCheckedChange={(v) => updateSettings({ smartScheduling: v })}
              />
            </div>
          </div>
        </section>

        {/* Add process + active list */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="surface p-5 lg:col-span-1">
            <div className="section-title">Add Process</div>
            <div className="section-sub">Inject a workload into the queue</div>

            <div className="mt-4 space-y-4">
              <Field label="Name">
                <Input
                  value={pName}
                  onChange={(e) => setPName(e.target.value)}
                  placeholder="e.g. video_encoder"
                  maxLength={32}
                  className="h-9"
                />
              </Field>
              <ControlSlider label="CPU" value={pCpu} onChange={setPCpu} min={1} max={100} unit="%" compact />
              <ControlSlider label="Memory" value={pMem} onChange={setPMem} min={64} max={4096} step={64} unit="MB" compact />
              <ControlSlider label="Priority" value={pPriority} onChange={setPPriority} min={1} max={10} compact />
              <button
                onClick={handleAdd}
                className="w-full h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-primary/90 transition-colors"
              >
                <Plus size={14} /> Inject Process
              </button>
            </div>
          </div>

          <div className="surface lg:col-span-2 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-border">
              <div>
                <div className="section-title">Active Processes</div>
                <div className="section-sub">{processes.length} running · click to remove</div>
              </div>
              <span className="pill pill-muted readout">{settings.running ? "live" : "paused"}</span>
            </div>

            <div className="divide-y divide-border max-h-[420px] overflow-y-auto scrollbar-thin">
              {processes.map((p) => {
                const isRunning = running?.id === p.id;
                const isStarving = p.starvation > 0.5;
                return (
                  <div
                    key={p.id}
                    className={cn(
                      "grid grid-cols-12 gap-3 items-center px-5 py-3 text-sm transition-colors hover:bg-[hsl(var(--surface-hover))]",
                      isRunning && "bg-[hsl(var(--primary)/0.06)]",
                    )}
                  >
                    <div className="col-span-1 readout text-xs text-muted-foreground">{p.id}</div>
                    <div className="col-span-4 flex items-center gap-2 min-w-0">
                      <span className={cn(
                        "w-1.5 h-1.5 rounded-full shrink-0",
                        isRunning ? "bg-primary animate-pulse-soft" : isStarving ? "bg-[hsl(var(--status-bad))]" : "bg-muted-foreground/40",
                      )} />
                      <span className="truncate font-medium">{p.name}</span>
                    </div>
                    <div className="col-span-3">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 h-1.5 bg-[hsl(var(--surface-3))] rounded-full overflow-hidden">
                          <div
                            className="h-full bar-fill transition-all duration-500"
                            style={{ width: `${p.cpu}%` }}
                          />
                        </div>
                        <span className="readout text-xs text-muted-foreground w-9 text-right">{p.cpu}%</span>
                      </div>
                    </div>
                    <div className="col-span-2 readout text-xs text-muted-foreground text-right">{p.memory} MB</div>
                    <div className="col-span-1 text-center">
                      <span className={cn("pill", isStarving ? "pill-warn" : "pill-muted")}>P{p.priority}</span>
                    </div>
                    <div className="col-span-1 text-right">
                      <button
                        onClick={() => removeProcess(p.id)}
                        className="p-1.5 rounded-md text-muted-foreground hover:text-[hsl(var(--status-bad))] hover:bg-[hsl(var(--status-bad)/0.1)] transition-colors"
                        title="Remove"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
              {processes.length === 0 && (
                <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                  No processes. Inject one to get started.
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}

/* ---------- helpers ---------- */

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="mt-1.5">{children}</div>
    </label>
  );
}

function StatRow({
  icon, label, value, tone, accent,
}: {
  icon: React.ReactNode; label: string; value: string; tone?: "ok" | "warn" | "bad"; accent?: boolean;
}) {
  return (
    <div className="flex items-center justify-between text-sm">
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="text-muted-foreground/70">{icon}</span>
        {label}
      </span>
      <span className={cn(
        "readout font-medium",
        accent && "text-primary",
        tone === "warn" && "text-[hsl(var(--status-warn))]",
        tone === "bad"  && "text-[hsl(var(--status-bad))]",
      )}>
        {value}
      </span>
    </div>
  );
}

function ControlSlider({
  label, value, onChange, min, max, step = 1, unit = "", compact = false, tooltip,
}: {
  label: string; value: number; onChange: (v: number) => void;
  min: number; max: number; step?: number; unit?: string; compact?: boolean; tooltip?: string;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-xs font-medium text-muted-foreground" title={tooltip}>
          {label}{tooltip && <span className="ml-1 opacity-60 cursor-help">ⓘ</span>}
        </span>
        <span className="readout text-sm font-medium">
          {value}<span className="text-muted-foreground text-xs ml-0.5">{unit}</span>
        </span>
      </div>
      <Slider
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onChange(v[0])}
        className={cn(compact && "")}
      />
    </div>
  );
}
