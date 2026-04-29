import { cn } from "@/lib/utils";
import { BookOpen, Sigma, Lightbulb } from "lucide-react";
import type { SimStore, AlgoKey } from "@/lib/sim-store";

const algorithms: Record<AlgoKey, {
  name: string;
  tagline: string;
  formula: string;
  pros: string[];
  cons: string[];
  steps: string[];
  bestFor: string;
}> = {
  RR: {
    name: "Round Robin",
    tagline: "Fair time-sharing — every process gets equal CPU slices.",
    formula: "quantum = fixed time slice (e.g. 4 ticks)",
    pros: ["Bounded response time", "Simple to implement", "No starvation"],
    cons: ["Poor for long jobs", "Many context switches", "Ignores priority"],
    steps: [
      "Maintain a FIFO ready queue.",
      "Pick the head of the queue and run it for one quantum.",
      "If the process isn't finished, push it back to the tail.",
      "Repeat — guarantees fairness and bounded waiting.",
    ],
    bestFor: "Interactive systems where responsiveness matters most.",
  },
  SJF: {
    name: "Shortest Job First",
    tagline: "Pick the job that will finish the quickest. Minimizes average wait.",
    formula: "next = argmin(predicted_burst_i)",
    pros: ["Minimizes average wait time", "Optimal for batch workloads"],
    cons: ["Requires burst prediction", "Long jobs can starve", "Not preemptive (in basic form)"],
    steps: [
      "Predict each process's next CPU burst (exponential avg).",
      "Pick the process with the smallest predicted burst.",
      "Run it until it blocks or completes.",
      "Update the prediction with the measured burst.",
    ],
    bestFor: "Batch processing and analytics workloads.",
  },
  PRIO: {
    name: "Priority + Aging",
    tagline: "Higher priority wins — aging prevents starvation.",
    formula: "effective_priority = base_priority + age_bonus",
    pros: ["Honors importance", "Aging stops starvation", "Flexible"],
    cons: ["Tuning aging is hard", "Can thrash under load"],
    steps: [
      "Each process has a base priority.",
      "Every tick, a waiting process gains +1 age bonus.",
      "Scheduler picks max(base + age).",
      "Reset age once the process runs.",
    ],
    bestFor: "Real-time systems and OS kernels.",
  },
};

const theory = [
  { name: "Response Time", eq: "T_response = T_first_run − T_arrival",  desc: "Time from arrival to first CPU slice." },
  { name: "Turnaround",    eq: "T_turn = T_wait + T_cpu",                desc: "Total time from submission to completion." },
  { name: "Throughput",    eq: "Θ = jobs_completed / time",              desc: "How many processes finish per unit time." },
  { name: "Starvation",    eq: "starve(p) = age(p) > threshold",         desc: "When a low-priority process is perpetually delayed." },
  { name: "Jain's Fairness", eq: "J = (Σxᵢ)² / (n · Σxᵢ²)",              desc: "1.0 = perfectly fair, 1/n = fully unfair." },
  { name: "Burst Prediction", eq: "τₙ₊₁ = α·tₙ + (1−α)·τₙ",             desc: "Exponential moving average of past CPU bursts (α ≈ 0.5)." },
];

export function LearningView({ store }: { store: SimStore }) {
  const { settings, running } = store;

  return (
    <div className="space-y-6">
      {/* Algorithm cards */}
      <section>
        <SectionHeader
          icon={<BookOpen size={14} />}
          title="Scheduling Algorithms"
          sub="Three classic strategies — pick one in any view to switch the simulation."
        />

        <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
          {(Object.keys(algorithms) as AlgoKey[]).map((k) => {
            const a = algorithms[k];
            const isActive = settings.algorithm === k;
            return (
              <button
                key={k}
                onClick={() => store.updateSettings({ algorithm: k })}
                className={cn(
                  "surface text-left p-5 transition-all",
                  isActive
                    ? "border-primary/60 ring-1 ring-primary/30 bg-[hsl(var(--primary)/0.04)]"
                    : "surface-hover",
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="font-display text-xs text-primary">{k}</div>
                  {isActive && <span className="pill pill-info">Active</span>}
                </div>
                <div className="mt-1.5 text-base font-semibold">{a.name}</div>
                <div className="mt-1 text-xs text-muted-foreground text-balance">{a.tagline}</div>

                <div className="mt-3 surface-2 px-3 py-2 readout text-xs">
                  <span className="text-muted-foreground mr-1.5">f(x) =</span>{a.formula}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--status-ok))] mb-1">Pros</div>
                    <ul className="space-y-0.5 text-muted-foreground">
                      {a.pros.map((x) => <li key={x}>+ {x}</li>)}
                    </ul>
                  </div>
                  <div>
                    <div className="text-[10px] uppercase tracking-wider text-[hsl(var(--status-warn))] mb-1">Cons</div>
                    <ul className="space-y-0.5 text-muted-foreground">
                      {a.cons.map((x) => <li key={x}>− {x}</li>)}
                    </ul>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* How it works (active) */}
      <section className="surface p-5">
        <SectionHeader
          icon={<Lightbulb size={14} />}
          title={`How ${algorithms[settings.algorithm].name} works`}
          sub="Step-by-step walkthrough of the active algorithm"
        />

        <ol className="mt-4 space-y-2.5">
          {algorithms[settings.algorithm].steps.map((s, i) => (
            <li key={i} className="flex gap-3">
              <span className="shrink-0 w-6 h-6 rounded-full bg-primary/15 border border-primary/30 text-primary text-xs font-semibold flex items-center justify-center readout">
                {i + 1}
              </span>
              <span className="text-sm leading-relaxed pt-0.5">{s}</span>
            </li>
          ))}
        </ol>

        {running && (
          <div className="mt-5 surface-2 p-4">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Right now</div>
            <div className="mt-1 text-sm">
              The scheduler chose{" "}
              <span className="font-semibold text-primary">{running.name}</span>{" "}
              <span className="text-muted-foreground">({running.id})</span> because it has the {" "}
              {settings.algorithm === "RR"
                ? "next slot in the round-robin queue."
                : settings.algorithm === "SJF"
                ? `lowest predicted burst (${running.predicted}%).`
                : `highest effective priority (P${running.priority} + aging).`}
            </div>
            <div className="mt-1 text-xs text-muted-foreground">
              Best for: {algorithms[settings.algorithm].bestFor}
            </div>
          </div>
        )}
      </section>

      {/* Formulas reference */}
      <section className="surface p-5">
        <SectionHeader
          icon={<Sigma size={14} />}
          title="Theory & Formulas"
          sub="Reference card — the math behind the metrics on the dashboard"
        />

        <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
          {theory.map((t) => (
            <div key={t.name} className="surface-2 p-4 transition-colors hover:border-primary/30">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold">{t.name}</div>
                <Sigma size={12} className="text-muted-foreground" />
              </div>
              <div className="mt-2 readout text-sm text-primary">{t.eq}</div>
              <div className="mt-1.5 text-xs text-muted-foreground leading-relaxed">{t.desc}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHeader({
  icon, title, sub,
}: { icon: React.ReactNode; title: string; sub: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-md bg-primary/15 border border-primary/30 text-primary flex items-center justify-center mt-0.5">
        {icon}
      </div>
      <div>
        <div className="section-title">{title}</div>
        <div className="section-sub">{sub}</div>
      </div>
    </div>
  );
}
