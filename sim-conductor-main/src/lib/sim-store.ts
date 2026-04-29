import { useCallback, useEffect, useMemo, useState } from "react";

/* ------------------------------------------------------------------ */
/*  Shared simulation store (mock — no backend logic touched).        */
/*  Lives as a hook so every view shares the same source of truth.    */
/* ------------------------------------------------------------------ */

export type Process = {
  id: string;
  name: string;
  cpu: number;        // current CPU usage %
  memory: number;     // MB
  priority: number;   // 1..10
  predicted: number;  // predicted CPU % (for accuracy / SJF)
  starvation: number; // 0..1
  arrivedAt: number;  // ms timestamp
};

export type AlgoKey = "RR" | "SJF" | "PRIO";

export type SimSettings = {
  algorithm: AlgoKey;
  speed: number;        // 1..100
  cpuLimit: number;     // 10..100
  starvationThreshold: number; // 1..100
  smartScheduling: boolean;
  running: boolean;
};

const initialProcesses: Process[] = [
  { id: "P01", name: "kernel_sched",  cpu: 12, memory:  256, priority: 9, predicted: 14, starvation: 0.05, arrivedAt: 0 },
  { id: "P02", name: "render_engine", cpu: 48, memory: 1280, priority: 7, predicted: 52, starvation: 0.10, arrivedAt: 0 },
  { id: "P03", name: "db_worker",     cpu: 32, memory:  920, priority: 5, predicted: 36, starvation: 0.20, arrivedAt: 0 },
  { id: "P04", name: "net_io",        cpu: 18, memory:  410, priority: 4, predicted: 22, starvation: 0.30, arrivedAt: 0 },
  { id: "P05", name: "audio_mix",     cpu: 11, memory:  220, priority: 6, predicted: 15, starvation: 0.10, arrivedAt: 0 },
  { id: "P06", name: "gc_sweep",      cpu: 28, memory:  640, priority: 3, predicted: 30, starvation: 0.55, arrivedAt: 0 },
];

const HISTORY_LEN = 40;

export function useSimStore() {
  const [processes, setProcesses] = useState<Process[]>(initialProcesses);
  const [settings, setSettings] = useState<SimSettings>({
    algorithm: "PRIO",
    speed: 50,
    cpuLimit: 80,
    starvationThreshold: 50,
    smartScheduling: true,
    running: true,
  });

  // Rolling history for sparklines
  const [cpuHistory, setCpuHistory] = useState<number[]>(() =>
    Array.from({ length: HISTORY_LEN }, (_, i) => 30 + Math.sin(i * 0.4) * 12 + 10),
  );
  const [memHistory, setMemHistory] = useState<number[]>(() =>
    Array.from({ length: HISTORY_LEN }, (_, i) => 40 + Math.cos(i * 0.3) * 10 + 15),
  );
  const [fairnessHistory, setFairnessHistory] = useState<number[]>(() =>
    Array.from({ length: HISTORY_LEN }, (_, i) => 0.7 + Math.sin(i * 0.5) * 0.1),
  );

  // Live wiggle — gentle, paused when not running
  useEffect(() => {
    if (!settings.running) return;
    const tickMs = Math.max(400, 1600 - settings.speed * 12);
    const id = setInterval(() => {
      setProcesses((prev) =>
        prev.map((p) => {
          const drift = (Math.random() - 0.5) * 8;
          const cpu = Math.max(2, Math.min(95, p.cpu + drift));
          const starvation = Math.max(
            0,
            Math.min(1, p.starvation + (Math.random() - 0.6) * 0.05),
          );
          return { ...p, cpu: Math.round(cpu), starvation };
        }),
      );
    }, tickMs);
    return () => clearInterval(id);
  }, [settings.running, settings.speed]);

  // Roll histories from current processes
  useEffect(() => {
    if (!settings.running) return;
    const id = setInterval(() => {
      setProcesses((curr) => {
        const cpuAvg = curr.reduce((a, p) => a + p.cpu, 0) / curr.length;
        const memAvg = curr.reduce((a, p) => a + p.memory, 0) / (curr.length * 60); // scale
        const xs = curr.map((p) => p.cpu);
        const sum = xs.reduce((a, b) => a + b, 0);
        const sqSum = xs.reduce((a, b) => a + b * b, 0);
        const fairness = sqSum > 0 ? (sum * sum) / (xs.length * sqSum) : 1;
        setCpuHistory((h) => [...h.slice(1), cpuAvg]);
        setMemHistory((h) => [...h.slice(1), memAvg]);
        setFairnessHistory((h) => [...h.slice(1), fairness]);
        return curr;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [settings.running]);

  const addProcess = useCallback(
    (p: Omit<Process, "id" | "predicted" | "starvation" | "arrivedAt">) => {
      const np: Process = {
        ...p,
        id: `P${String(Date.now()).slice(-4)}`,
        predicted: p.cpu,
        starvation: 0,
        arrivedAt: Date.now(),
      };
      setProcesses((prev) => [...prev, np]);
      // mock backend call (kept identical to previous behavior)
      console.log("[mock POST] /api/custom_process", np);
      return np;
    },
    [],
  );

  const removeProcess = useCallback((id: string) => {
    setProcesses((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const updateProcess = useCallback((id: string, patch: Partial<Process>) => {
    setProcesses((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const updateSettings = useCallback((patch: Partial<SimSettings>) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  // Derived metrics
  const metrics = useMemo(() => {
    const n = processes.length;
    const cpuAvg = n ? processes.reduce((a, p) => a + p.cpu, 0) / n : 0;
    const memTotal = processes.reduce((a, p) => a + p.memory, 0);
    const xs = processes.map((p) => p.cpu);
    const sum = xs.reduce((a, b) => a + b, 0);
    const sqSum = xs.reduce((a, b) => a + b * b, 0);
    const fairness = sqSum > 0 ? (sum * sum) / (n * sqSum) : 1;
    const starving = processes.filter((p) => p.starvation > 0.5).length;
    const errs = processes.map((p) => Math.abs(p.cpu - p.predicted));
    const accuracy =
      n > 0
        ? Math.max(0, 100 - (errs.reduce((a, b) => a + b, 0) / n))
        : 100;
    const throughput = Math.round(40 + settings.speed * 0.6 + cpuAvg * 0.2);
    const avgWait = Math.round(300 - settings.speed * 1.5 + (1 - fairness) * 200);

    let health: "ok" | "warn" | "bad" = "ok";
    if (cpuAvg > 85 || starving > 1) health = "bad";
    else if (cpuAvg > 70 || fairness < 0.75 || starving > 0) health = "warn";

    return { cpuAvg, memTotal, fairness, starving, accuracy, throughput, avgWait, health };
  }, [processes, settings.speed]);

  // Currently "running" process under selected algorithm
  const running = useMemo(() => {
    if (settings.algorithm === "SJF") {
      return [...processes].sort((a, b) => a.predicted - b.predicted)[0];
    }
    if (settings.algorithm === "PRIO") {
      return [...processes].sort(
        (a, b) =>
          b.priority + b.starvation * 5 - (a.priority + a.starvation * 5),
      )[0];
    }
    return processes[Math.floor(Date.now() / 2000) % processes.length];
  }, [processes, settings.algorithm]);

  return {
    processes,
    settings,
    metrics,
    running,
    cpuHistory,
    memHistory,
    fairnessHistory,
    addProcess,
    removeProcess,
    updateProcess,
    updateSettings,
  };
}

export type SimStore = ReturnType<typeof useSimStore>;
