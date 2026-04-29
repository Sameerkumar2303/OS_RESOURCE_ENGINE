import { ReactNode } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  LineChart,
  Boxes,
  GraduationCap,
  Cpu,
  Circle,
} from "lucide-react";

export type TabKey = "dashboard" | "analytics" | "visualization" | "learning";

const NAV: { id: TabKey; label: string; icon: typeof LayoutDashboard; hint: string }[] = [
  { id: "dashboard",     label: "Dashboard",     icon: LayoutDashboard, hint: "Live metrics & controls" },
  { id: "analytics",     label: "Analytics",     icon: LineChart,       hint: "Charts & trends" },
  { id: "visualization", label: "Visualization", icon: Boxes,           hint: "Gantt & 3D" },
  { id: "learning",      label: "Learning",      icon: GraduationCap,   hint: "Algorithms & theory" },
];

export function AppShell({
  tab,
  setTab,
  health,
  running,
  children,
}: {
  tab: TabKey;
  setTab: (t: TabKey) => void;
  health: "ok" | "warn" | "bad";
  running: boolean;
  children: ReactNode;
}) {
  const active = NAV.find((n) => n.id === tab)!;
  const healthLabel = health === "ok" ? "Healthy" : health === "warn" ? "Degraded" : "Overloaded";
  const healthClass = health === "ok" ? "pill-ok" : health === "warn" ? "pill-warn" : "pill-bad";

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Sidebar */}
      <aside className="hidden md:flex w-60 shrink-0 flex-col border-r border-border bg-[hsl(var(--sidebar-background))]">
        <div className="px-4 py-5 flex items-center gap-2.5 border-b border-border">
          <div className="w-8 h-8 rounded-md bg-primary/15 border border-primary/30 flex items-center justify-center">
            <Cpu size={16} className="text-primary" />
          </div>
          <div className="leading-tight">
            <div className="text-sm font-semibold">OS Engine</div>
            <div className="text-[11px] text-muted-foreground">Resource Scheduler</div>
          </div>
        </div>

        <nav className="p-2 flex-1 flex flex-col gap-0.5">
          <div className="px-3 pt-3 pb-1.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Workspace
          </div>
          {NAV.map((n) => {
            const Icon = n.icon;
            return (
              <button
                key={n.id}
                onClick={() => setTab(n.id)}
                data-active={tab === n.id}
                className="nav-item w-full text-left"
                title={n.hint}
              >
                <Icon size={16} />
                <span>{n.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <div className="surface-2 p-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-muted-foreground">System</span>
              <span className={cn("pill", healthClass)}>
                <Circle size={6} fill="currentColor" />
                {healthLabel}
              </span>
            </div>
            <div className="mt-1.5 text-xs text-muted-foreground">
              {running ? "Simulation running" : "Simulation paused"}
            </div>
          </div>
        </div>
      </aside>

      {/* Main column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Topbar */}
        <header className="sticky top-0 z-30 backdrop-blur bg-background/80 border-b border-border">
          <div className="px-5 sm:px-8 py-3.5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <div className="md:hidden w-8 h-8 rounded-md bg-primary/15 border border-primary/30 flex items-center justify-center">
                <Cpu size={16} className="text-primary" />
              </div>
              <div className="min-w-0">
                <h1 className="text-base font-semibold truncate">{active.label}</h1>
                <div className="text-xs text-muted-foreground truncate">{active.hint}</div>
              </div>
            </div>

            {/* Mobile tab switcher */}
            <nav className="md:hidden flex items-center gap-1 overflow-x-auto scrollbar-thin">
              {NAV.map((n) => (
                <button
                  key={n.id}
                  onClick={() => setTab(n.id)}
                  className={cn(
                    "px-2.5 py-1.5 text-xs rounded-md whitespace-nowrap transition-colors",
                    tab === n.id ? "bg-surface-hover text-foreground bg-[hsl(var(--surface-hover))]" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {n.label}
                </button>
              ))}
            </nav>

            <div className="hidden sm:flex items-center gap-2">
              <span className={cn("pill", healthClass)}>
                <Circle size={6} fill="currentColor" />
                {healthLabel}
              </span>
              <span className="pill pill-muted readout">
                {new Date().toISOString().slice(11, 19)} UTC
              </span>
            </div>
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 px-5 sm:px-8 py-6 max-w-[1480px] w-full mx-auto">
          <div key={tab} className="animate-fade-in">{children}</div>
        </main>
      </div>
    </div>
  );
}
