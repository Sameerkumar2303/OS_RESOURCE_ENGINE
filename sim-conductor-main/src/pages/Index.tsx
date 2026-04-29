import { useState } from "react";
import { AppShell, type TabKey } from "@/components/AppShell";
import { useSimStore } from "@/lib/sim-store";
import { DashboardView } from "@/views/DashboardView";
import { AnalyticsView } from "@/views/AnalyticsView";
import { VisualizationView } from "@/views/VisualizationView";
import { LearningView } from "@/views/LearningView";

const Index = () => {
  const [tab, setTab] = useState<TabKey>("dashboard");
  const store = useSimStore();

  return (
    <AppShell
      tab={tab}
      setTab={setTab}
      health={store.metrics.health}
      running={store.settings.running}
    >
      {tab === "dashboard"     && <DashboardView     store={store} />}
      {tab === "analytics"     && <AnalyticsView     store={store} />}
      {tab === "visualization" && <VisualizationView store={store} />}
      {tab === "learning"      && <LearningView      store={store} />}
    </AppShell>
  );
};

export default Index;
