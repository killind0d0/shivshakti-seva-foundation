"use client";

import React, { useState, useRef } from "react";
import {
  AlertTriangle,
  Volume2,
  VolumeX,
  Terminal,
  ShieldOff,
  CheckCircle2,
  Sparkles,
  Lock,
} from "lucide-react";
import SpatialVoxelCanvas, {
  ThemePreset,
  VoxelPhase,
} from "@/components/SpatialVoxelCanvas";
import { siteStatus } from "@/config/siteStatus";
import { playUiTick, playRippleTone, playSnapTone } from "@/lib/uiSound";

type TabId = "notice" | "timeline" | "restore";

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
    glow: "rgba(239, 68, 68, 0.22)",
    badge: "text-red-300 border-red-500/30 bg-red-500/10",
  },
  {
    id: "amber",
    label: "Amber",
    swatch: "bg-amber-500",
    glow: "rgba(245, 158, 11, 0.22)",
    badge: "text-amber-300 border-amber-500/30 bg-amber-500/10",
  },
  {
    id: "cyber",
    label: "Cyber",
    swatch: "bg-purple-500",
    glow: "rgba(168, 85, 247, 0.22)",
    badge: "text-purple-300 border-purple-500/30 bg-purple-500/10",
  },
  {
    id: "frost",
    label: "Frost",
    swatch: "bg-sky-400",
    glow: "rgba(56, 189, 248, 0.22)",
    badge: "text-sky-300 border-sky-400/30 bg-sky-400/10",
  },
];

const PHASE_LABELS: Record<VoxelPhase, string> = {
  idle: "01 ORBIT",
  ripple: "02 RIPPLE",
  shatter: "03 SCATTER",
  snap: "04 SNAP",
};

export default function SuspendedPage() {
  const [preset, setPreset] = useState<ThemePreset>("crimson");
  const [phase, setPhase] = useState<VoxelPhase>("idle");
  const [activeTab, setActiveTab] = useState<TabId>("notice");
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

  const switchTab = (tab: TabId, pitch: number) => {
    setActiveTab(tab);
    playUiTick(soundEnabled, pitch);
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

  return (
    <div
      className="relative min-h-screen overflow-hidden bg-[#090a0f] text-zinc-100 flex flex-col justify-between select-none"
      style={{
        backgroundImage:
          "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
        backgroundSize: "44px 44px",
      }}
    >
      {/* Ambient spatial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 transition-all duration-500"
        style={{
          background: `radial-gradient(680px circle at 72% 45%, ${currentTheme.glow}, transparent 68%)`,
        }}
      />

      {/* Interactive 3D Voxel Lock Sculpture */}
      <SpatialVoxelCanvas
        preset={preset}
        onPhaseChange={setPhase}
        onPulse={() => playRippleTone(soundEnabled)}
        onSnap={() => playSnapTone(soundEnabled)}
      />

      {/* Top Spatial HUD Bar */}
      <header className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pt-5 flex flex-wrap items-center justify-between gap-3">
        <div
          data-interactive-ui="true"
          className="inline-flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-white/[0.04] border border-white/10 backdrop-blur-md text-xs font-mono tracking-wider text-zinc-300"
        >
          <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
          <span>HTTP 503</span>
          <span className="text-zinc-600">•</span>
          <span className="text-zinc-400">{PHASE_LABELS[phase]}</span>
        </div>

        <div
          data-interactive-ui="true"
          className="flex items-center gap-2 bg-white/[0.04] border border-white/10 backdrop-blur-md rounded-full p-1"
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

      {/* Main Spatial Console */}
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
          className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-zinc-950/75 backdrop-blur-2xl shadow-[0_30px_90px_rgba(0,0,0,0.75)] p-6 sm:p-8 overflow-hidden"
        >
          {/* Specular pointer sheen */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 opacity-60 transition-opacity"
            style={{
              background: `radial-gradient(420px circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.08), transparent 60%)`,
            }}
          />

          <div className="relative space-y-6">
            {/* Status badge + icon */}
            <div className="flex items-center justify-between gap-4">
              <span
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-mono uppercase tracking-wider border ${currentTheme.badge}`}
              >
                <ShieldOff className="w-3.5 h-3.5" />
                Service Suspended
              </span>
              <span className="text-[11px] font-mono text-zinc-500 flex items-center gap-1">
                <Lock className="w-3 h-3" />
                LOCKED
              </span>
            </div>

            {/* Primary Heading */}
            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">
                {siteStatus.heading}
              </h1>
              <p className="text-sm sm:text-base text-zinc-300 leading-relaxed">
                {siteStatus.message}
              </p>
            </div>

            {/* Bencho-style Tactile Tab Bar */}
            <div
              role="tablist"
              aria-label="Suspension details"
              className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-white/[0.04] border border-white/10"
            >
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "notice"}
                onClick={() => switchTab("notice", 640)}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  activeTab === "notice"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>Notice</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "timeline"}
                onClick={() => switchTab("timeline", 720)}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  activeTab === "timeline"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Terminal className="w-3.5 h-3.5" />
                <span>Status Log</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === "restore"}
                onClick={() => switchTab("restore", 800)}
                className={`flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl text-xs sm:text-sm font-medium transition cursor-pointer ${
                  activeTab === "restore"
                    ? "bg-white text-zinc-950 shadow-sm"
                    : "text-zinc-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Restore</span>
              </button>
            </div>

            {/* Tab Content Panel */}
            <div className="rounded-2xl bg-black/50 border border-white/10 p-4 sm:p-5 min-h-[152px] flex flex-col justify-center">
              {activeTab === "notice" && (
                <div className="space-y-3 text-sm text-zinc-300">
                  <div className="flex items-start gap-3">
                    <span className="mt-1 w-2 h-2 rounded-full bg-red-500 shrink-0" />
                    <p className="leading-relaxed">
                      All public pages and backend APIs have been suspended due to
                      unpaid development invoices and repeated payment failures over
                      the past 3 months.
                    </p>
                  </div>
                  <p className="text-xs text-zinc-400 pl-5">
                    {siteStatus.subMessage}
                  </p>
                </div>
              )}

              {activeTab === "timeline" && (
                <div className="font-mono text-xs space-y-2 text-zinc-300">
                  <div className="flex items-center gap-2 text-zinc-500 pb-1 border-b border-white/10">
                    <span className="w-2 h-2 rounded-full bg-red-500/80" />
                    <span className="w-2 h-2 rounded-full bg-amber-500/80" />
                    <span className="w-2 h-2 rounded-full bg-emerald-500/80" />
                    <span className="ml-1">gateway-status.log</span>
                  </div>
                  <p>
                    <span className="text-zinc-500">[STATE]</span>{" "}
                    <span className="text-red-400">SUSPENDED (HTTP 503)</span>
                  </p>
                  <p>
                    <span className="text-zinc-500">[REASON]</span>{" "}
                    <span className="text-amber-300">
                      PAYMENT_FAILURE_OVERDUE_90_DAYS
                    </span>
                  </p>
                  <p>
                    <span className="text-zinc-500">[ROUTES]</span>{" "}
                    <span className="text-zinc-200">
                      ALL WEB &amp; API ENDPOINTS LOCKED
                    </span>
                  </p>
                  <p>
                    <span className="text-zinc-500">[UNLOCK]</span>{" "}
                    <span className="text-emerald-400">
                      AWAITING_FULL_SETTLEMENT
                    </span>
                  </p>
                </div>
              )}

              {activeTab === "restore" && (
                <ol className="space-y-2.5 text-xs sm:text-sm text-zinc-300">
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                      01
                    </span>
                    <span>Clear the pending invoice balance with the developer.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                      02
                    </span>
                    <span>Confirm payment receipt &amp; settlement clearance.</span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <span className="font-mono text-[11px] px-2 py-0.5 rounded bg-white/10 text-zinc-200">
                      03
                    </span>
                    <span>Full site access &amp; APIs are restored immediately.</span>
                  </li>
                </ol>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Bottom Interactive Spatial Prompt */}
      <footer className="relative z-10 w-full max-w-6xl mx-auto px-4 sm:px-8 pb-5 flex flex-wrap items-center justify-between gap-3 text-xs text-zinc-500 font-mono">
        <div className="inline-flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-zinc-400" />
          <span>Move to orbit 3D lock · Click backdrop to ripple · Hold to scatter</span>
        </div>
        <span>STATUS: PAYMENT_REQUIRED</span>
      </footer>
    </div>
  );
}
