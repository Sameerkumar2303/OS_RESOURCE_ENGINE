import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/*  Animated background — grid + scanning beam + drifting particles   */
/* ------------------------------------------------------------------ */
export function HudBackground() {
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      {/* deep gradient wash */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse at 20% 10%, hsl(265 60% 18% / 0.45), transparent 55%), radial-gradient(ellipse at 80% 90%, hsl(195 80% 14% / 0.55), transparent 60%), linear-gradient(180deg, hsl(220 75% 5%), hsl(208 70% 7%))",
        }}
      />
      {/* large grid */}
      <div
        className="absolute inset-0 opacity-[0.08]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(var(--hud-cyan)) 1px, transparent 1px), linear-gradient(90deg, hsl(var(--hud-cyan)) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
          maskImage: "radial-gradient(ellipse at center, black 40%, transparent 80%)",
        }}
      />
      {/* slow scanning beam */}
      <div
        className="absolute inset-x-0 h-[40vh]"
        style={{
          background:
            "linear-gradient(180deg, transparent, hsl(var(--hud-cyan) / 0.06) 50%, transparent)",
          animation: "hud-scan 9s linear infinite",
        }}
      />
      {/* drifting particles */}
      {Array.from({ length: 14 }).map((_, i) => (
        <span
          key={i}
          className="absolute block w-1 h-1 rounded-full bg-[hsl(var(--hud-cyan))]"
          style={{
            left: `${(i * 73) % 100}%`,
            top: `${(i * 37) % 100}%`,
            opacity: 0.35,
            boxShadow: "0 0 8px hsl(var(--hud-cyan))",
            animation: `hud-drift ${8 + (i % 5) * 2}s ease-in-out ${i * 0.4}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Rotating radar — pure SVG, lightweight                            */
/* ------------------------------------------------------------------ */
export function HudRadar({
  size = 120,
  className,
  label = "SCAN",
}: {
  size?: number;
  className?: string;
  label?: string;
}) {
  return (
    <div
      className={cn("relative", className)}
      style={{ width: size, height: size }}
      aria-label="System scanning radar"
    >
      {/* outer rotating ring */}
      <svg
        viewBox="0 0 100 100"
        className="absolute inset-0"
        style={{ animation: "hud-sweep 18s linear infinite" }}
      >
        {Array.from({ length: 60 }).map((_, i) => (
          <line
            key={i}
            x1="50"
            y1="2"
            x2="50"
            y2={i % 5 === 0 ? "8" : "5"}
            stroke="hsl(var(--hud-cyan))"
            strokeOpacity={i % 5 === 0 ? 0.9 : 0.3}
            strokeWidth="0.6"
            transform={`rotate(${i * 6} 50 50)`}
          />
        ))}
      </svg>
      {/* concentric rings */}
      <svg viewBox="0 0 100 100" className="absolute inset-0">
        {[42, 32, 22, 12].map((r) => (
          <circle
            key={r}
            cx="50"
            cy="50"
            r={r}
            fill="none"
            stroke="hsl(var(--hud-cyan) / 0.35)"
            strokeWidth="0.5"
          />
        ))}
        <line x1="50" y1="8" x2="50" y2="92" stroke="hsl(var(--hud-cyan) / 0.25)" strokeWidth="0.4" />
        <line x1="8" y1="50" x2="92" y2="50" stroke="hsl(var(--hud-cyan) / 0.25)" strokeWidth="0.4" />
        <circle cx="50" cy="50" r="2" fill="hsl(var(--hud-cyan))" />
        {/* "blips" */}
        <circle cx="68" cy="36" r="1.4" fill="hsl(var(--hud-coral))">
          <animate attributeName="opacity" values="1;0.2;1" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <circle cx="34" cy="62" r="1.2" fill="hsl(var(--hud-amber))">
          <animate attributeName="opacity" values="0.2;1;0.2" dur="3.1s" repeatCount="indefinite" />
        </circle>
      </svg>
      {/* sweeping cone */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "conic-gradient(from 0deg, hsl(var(--hud-cyan) / 0.55), hsl(var(--hud-cyan) / 0.0) 70deg, transparent 360deg)",
          borderRadius: "50%",
          mask: "radial-gradient(circle at center, transparent 6px, black 7px, black 46px, transparent 47px)",
          WebkitMask:
            "radial-gradient(circle at center, transparent 6px, black 7px, black 46px, transparent 47px)",
          animation: "hud-sweep 4s linear infinite",
          filter: "drop-shadow(0 0 6px hsl(var(--hud-cyan) / 0.7))",
        }}
      />
      {/* label */}
      <div className="absolute -bottom-4 left-0 right-0 text-center hud-label font-mono-hud">
        {label}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Glowing cylinder — for 3D process viz                             */
/* ------------------------------------------------------------------ */
export function HudCylinder({
  height,
  width = 38,
  color = "cyan",
  active = false,
  label,
}: {
  height: number;
  width?: number;
  color?: "cyan" | "coral" | "amber";
  active?: boolean;
  label?: string;
}) {
  const stroke =
    color === "coral"
      ? "hsl(var(--hud-coral))"
      : color === "amber"
      ? "hsl(var(--hud-amber))"
      : "hsl(var(--hud-cyan))";
  const ringR = width / 2;

  return (
    <div
      className="relative"
      style={{
        width,
        height,
        animation: active ? "hud-float 1.6s ease-in-out infinite" : undefined,
      }}
    >
      {/* vertical light beam */}
      <div
        className="absolute left-1/2 -translate-x-1/2 bottom-0"
        style={{
          width: width * 0.55,
          height: height + 30,
          background: `linear-gradient(180deg, ${stroke} 0%, transparent 80%)`,
          opacity: active ? 0.45 : 0.2,
          filter: "blur(6px)",
        }}
      />
      {/* body */}
      <div
        className="absolute left-0 bottom-3 w-full"
        style={{
          height: Math.max(8, height - 12),
          background: `linear-gradient(180deg, ${stroke} 0%, hsl(var(--hud-deep)) 130%)`,
          border: `1px solid ${stroke}`,
          borderRadius: `${ringR}px / 6px`,
          boxShadow: `0 0 14px ${stroke}, inset 0 0 12px ${stroke}55`,
        }}
      />
      {/* rotating top ring */}
      <div
        className="absolute left-0 w-full"
        style={{
          bottom: height - 8,
          height: 10,
          borderRadius: "50%",
          border: `1.5px solid ${stroke}`,
          boxShadow: `0 0 10px ${stroke}`,
          background: "transparent",
          animation: "hud-sweep 6s linear infinite",
          transformOrigin: "center",
        }}
      />
      {/* base ellipse */}
      <div
        className="absolute left-0 bottom-0 w-full"
        style={{
          height: 10,
          borderRadius: "50%",
          border: `1px solid ${stroke}AA`,
          background: `radial-gradient(ellipse at center, ${stroke}55, transparent 70%)`,
        }}
      />
      {label && (
        <div
          className="absolute -bottom-5 left-1/2 -translate-x-1/2 text-[9px] font-mono-hud whitespace-nowrap"
          style={{ color: stroke }}
        >
          {label}
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Radar pad — circular base for 3D viz                              */
/* ------------------------------------------------------------------ */
export function HudRadarPad({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full" style={{ height: 320 }}>
      {/* ground rings */}
      <div className="absolute inset-x-0 bottom-0 mx-auto" style={{ width: "85%", height: 80 }}>
        <svg viewBox="0 0 400 80" className="w-full h-full" preserveAspectRatio="none">
          {[80, 60, 40, 22].map((r, i) => (
            <ellipse
              key={i}
              cx="200"
              cy="70"
              rx={r * 2.5}
              ry={r * 0.45}
              fill="none"
              stroke="hsl(var(--hud-cyan))"
              strokeOpacity={0.15 + i * 0.08}
              strokeWidth="0.6"
            />
          ))}
          <ellipse cx="200" cy="70" rx="190" ry="34" fill="hsl(var(--hud-cyan) / 0.04)" />
        </svg>
      </div>
      {/* sweeping pad highlight */}
      <div
        className="absolute inset-x-0 bottom-0 mx-auto"
        style={{
          width: "85%",
          height: 80,
          background:
            "conic-gradient(from 90deg at 50% 100%, transparent, hsl(var(--hud-cyan) / 0.18), transparent 120deg)",
          animation: "hud-sweep 12s linear infinite",
          filter: "blur(2px)",
          maskImage: "linear-gradient(180deg, transparent, black)",
        }}
      />
      <div className="relative z-10 h-full">{children}</div>
    </div>
  );
}
