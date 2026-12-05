"use client";

import React, { useState, useRef } from "react";
import {
  Volume2,
  VolumeX,
  Lock,
  AlertTriangle,
  Hourglass,
  Ban,
  Flame,
} from "lucide-react";
import SpatialVoxelCanvas, {
  SHAPE_ORDER,
  ShapeKind,
  ThemePreset,
  VoxelPhase,
} from "@/components/SpatialVoxelCanvas";
import { siteStatus } from "@/config/siteStatus";
import { playUiTick, playSandBurst, playSnapTone } from "@/lib/uiSound";

const PRESET_META: Array<{
  id: ThemePreset;
  label: string;
  swatch: string;
  glow: string;
  badge: string;
}> = [
  {
    id: "crimson",
    label: "Crimson",
    swatch: "bg-red-500",
    glow: "rgba(239, 68, 68, 0.24)",
    badge: "text-red-300 border-red-500/30 bg-red-500/10",
  },
  {
    id: "amber",
    label: "Amber",
    swatch: "bg-amber-500",
    glow: "rgba(245, 158, 11, 0.24)",
    badge: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  },
  {
    id: "cyber",
    label: "Cyber",
    swatch: "bg-purple-500",
    glow: "rgba(168, 85, 247, 0.24)",
    badge: "text-purple-300 border-purple-500/30 bg-purple-500/10",
  },
  {
    id: "frost",
    label: "Frost",
    swatch: "bg-sky-400",
    glow: "rgba(56, 189, 248, 0.24)",
    badge: "text-sky-300 border-sky-400/30 bg-sky-400/10",
  },
];

const SHAPE_META: Array<{
  id: ShapeKind;
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "lock", label: "Lock", Icon: Lock },
  { id: "alert", label: "Alert", Icon: AlertTriangle },
  { id: "hourglass", label: "Hourglass", Icon: Hourglass },
  { id: "blocked", label: "Blocked", Icon: Ban },
];

const PHASE_LABELS: Record<VoxelPhase, string> = {
  idle: "01 ORBIT",
  sand: "02 SAND",
  inferno: "03 INFERNO",
  snap: "04 SNAP",
};

export default function SuspendedPage() {
  const [preset, setPreset] = useState<ThemePreset>("crimson");
  const [shape, setShape] = useState<ShapeKind>("lock");
  const [phase, setPhase] = useState<VoxelPhase>("idle");
  const [heat, setHeat] = useState<number>(0);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [tilt, setTilt] = useState<{ rx: number; ry: number; gx: number; gy: number }>({
    rx: 0,
    ry: 0,
    gx: 50,
    gy: 50,
  });

  const cardRef = useRef<HTMLDivElement | null>(null);
  const currentTheme =
    PRESET_META.find((p) => p.id === preset) ?? PRESET_META[0];

  const handleCardMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - py) * 7,
      ry: (px - 0.5) * 9,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetCardTilt = () => {
    setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  const cycleShape = () => {
    setShape((prev) => {
      const idx = SHAPE_ORDER.indexOf(prev);
      return SHAPE_ORDER[(idx + 1) % SHAPE_ORDER.length];
    });
  };

  const selectShape = (next: ShapeKind, idx: number) => {
    setShape(next);
    playUiTick(soundEnabled, 560 + idx * 80);
  };

  const switchPreset = (id: ThemePreset, index: number) => {
    setPreset(id);
    playUiTick(soundEnabled, 520 + index * 90);
  };

  const toggleSound = () => {
    const next = !soundEnabled;
    setSoundEnabled(next);
    if (next) {
      playUiTick(true, 760);
    }
  };

  const activeGlow =
    heat > 0.15
      ? `rgba(255, ${Math.round(145 - heat * 65)}, 24, ${(0.24 + heat * 0.24).toFixed(2)})`
      : currentTheme.glow;

  return (
    <div
      className="relative min-h-screen overflow-hidden bg-[#090a0f] text-zinc-100 flex flex-col justify-between select-none"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.03) 1px, transparent 1px)",
        backgroundSize: "40px 40px",
      }}
    >
      {/* Ambient spatial glow (intensifies during inferno hold) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-colors duration-300"
        style={{
          background: `radial-gradient(660px circle at 72% 46%, ${activeGlow}, transparent 68%)`,
        }}
      />

      {/* Interactive 3D Micro-Pixel Sand & Inferno Canvas */}
      <SpatialVoxelCanvas
        preset={preset}
        shape={shape}
        onPhaseChange={setPhase}
        onHeatChange={setHeat}
        onCycleShape={cycleShape}
        onSandBurst={() => playSandBurst(soundEnabled)}
        onSnap={() => playSnapTone(soundEnabled)}
      />

      {/* Top Spatial HUD Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          data-interactive-ui="true"
          className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md text-xs font-mono tracking-wider text-zinc-300"
        >
          <span
            className={`w-2 h-2 rounded-full ${
              phase === "inferno"
                ? "bg-orange-400 animate-ping"
                : "bg-red-500 animate-pulse"
            }`}
          />
          <span>HTTP 503</span>
          <span className="text-zinc-600">•</span>
          <span className={phase === "inferno" ? "text-orange-300" : "text-zinc-400"}>
            {PHASE_LABELS[phase]}
            {phase === "inferno" ? ` ${Math.round(heat * 100)}%` : ""}
          </span>
        </div>

        <div
          data-interactive-ui="true"
          className="flex items-center gap-1.5 bg-white/[0.04] border border-white/10 backdrop-blur-md rounded-full p-1"
        >
          {PRESET_META.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => switchPreset(item.id, idx)}
              aria-label={`Switch theme to ${item.label}`}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs transition cursor-pointer ${
                preset === item.id
                  ? "bg-white/15 text-white font-medium"
                  : "text-zinc-400 hover:text-zinc-200"
              }`}
            >
              <span className={`w-2.5 h-2.5 rounded-full ${item.swatch}`} />
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          ))}

          <div className="w-px h-4 bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={toggleSound}
            aria-label={soundEnabled ? "Mute UI sounds" : "Enable UI sounds"}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs text-zinc-300 hover:bg-white/10 transition cursor-pointer"
          >
            {soundEnabled ? (
              <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            ) : (
              <VolumeX className="w-3.5 h-3.5 text-zinc-500" />
            )}
            <span className="hidden sm:inline font-mono">
              {soundEnabled ? "SFX" : "MUTE"}
            </span>
          </button>
        </div>
      </header>

      {/* Main Spatial Glass Card */}
      <main className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 py-8 flex-1 flex items-center">
        <div
          ref={cardRef}
          data-interactive-ui="true"
          onPointerMove={handleCardMove}
          onPointerLeave={resetCardTilt}
          style={{
            transform: `perspective(1200px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
            transition: "transform 180ms cubic-bezier(0.22, 1, 0.36, 1)",
          }}
          className="relative w-full max-w-md rounded-3xl border border-white/15 bg-zinc-950/70 backdrop-blur-2xl shadow-[0_30px_90px_rgba(0,0,0,0.75)] p-6 sm:p-8 overflow-hidden"
        >
          {/* Specular pointer sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60"
            style={{
              background: `radial-gradient(380px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.08), transparent 60%)`,
            }}
          />

          <div className="relative space-y-6">
            <span
              className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-mono uppercase tracking-wider border ${currentTheme.badge}`}
            >
              <Lock className="w-3 h-3" />
              503 • Suspended
            </span>

            <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
              {siteStatus.heading}
            </h1>

            {/* Compact shape switcher */}
            <div className="pt-2 border-t border-white/10">
              <div className="grid grid-cols-4 gap-1.5">
                {SHAPE_META.map(({ id, label, Icon }, idx) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectShape(id, idx)}
                    className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-xl text-[11px] font-mono transition cursor-pointer border ${
                      shape === id
                        ? "bg-white/15 border-white/25 text-white"
                        : "bg-white/[0.03] border-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.07]"
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Interactive Spatial Prompt */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 font-mono">
        <div className="inline-flex items-center gap-2">
          <Flame className="w-3.5 h-3.5 text-orange-400/80" />
          <span>Brush sand · Tap to ripple · Hold for inferno &amp; morph</span>
        </div>
        <span>SHAPE: {shape.toUpperCase()}</span>
      </footer>
    </div>
  );
}
