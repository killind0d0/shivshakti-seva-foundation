"use client";

import React, { useEffect, useRef } from "react";

export type ThemePreset = "crimson" | "amber" | "cyber" | "frost";
export type ShapeKind = "lock" | "alert" | "hourglass" | "blocked";
export type VoxelPhase = "idle" | "sand" | "inferno" | "snap";

export const SHAPE_ORDER: ShapeKind[] = [
  "lock",
  "alert",
  "hourglass",
  "blocked",
];

interface PaletteColors {
  primary: [number, number, number];
  secondary: [number, number, number];
  accent: [number, number, number];
}

const PALETTES: Record<ThemePreset, PaletteColors> = {
  crimson: {
    primary: [239, 68, 68],
    secondary: [185, 28, 28],
    accent: [251, 146, 60],
  },
  amber: {
    primary: [245, 158, 11],
    secondary: [180, 83, 9],
    accent: [253, 224, 71],
  },
  cyber: {
    primary: [168, 85, 247],
    secondary: [59, 130, 246],
    accent: [34, 211, 238],
  },
  frost: {
    primary: [56, 189, 248],
    secondary: [37, 99, 235],
    accent: [224, 242, 254],
  },
};

const TARGET_SHAPE_POINTS = 900;
const AMBIENT_DUST_COUNT = 120;

interface ShapePoint {
  x: number;
  y: number;
  z: number;
  size: number;
  tone: "primary" | "secondary" | "accent";
}

interface SandPixel {
  hx: number;
  hy: number;
  hz: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  prevSx: number;
  prevSy: number;
  hasPrev: boolean;
  size: number;
  tone: "primary" | "secondary" | "accent";
  seed: number;
  orbitAngle: number;
  orbitRadius: number;
  isAmbient: boolean;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normalizePoints(raw: ShapePoint[], seed: number): ShapePoint[] {
  const rng = mulberry32(seed);
  const shuffled = [...raw];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  const out: ShapePoint[] = [];
  if (shuffled.length === 0) return out;
  for (let i = 0; i < TARGET_SHAPE_POINTS; i++) {
    const src = shuffled[i % shuffled.length];
    const jitter = i >= shuffled.length ? (rng() - 0.5) * 2.5 : 0;
    out.push({
      x: src.x + jitter,
      y: src.y + jitter,
      z: src.z,
      size: src.size,
      tone: src.tone,
    });
  }
  return out;
}

function buildLockPoints(): ShapePoint[] {
  const pts: ShapePoint[] = [];
  const step = 6.2;

  // Padlock body
  for (let gx = -10; gx <= 10; gx++) {
    for (let gy = -2; gy <= 12; gy++) {
      // Chamfered corners
      if (Math.abs(gx) === 10 && (gy === -2 || gy === 12)) continue;
      // Keyhole cutout
      const inKeyholeCircle = gx * gx + (gy - 3.5) * (gy - 3.5) <= 4.5;
      const inKeyholeSlot = Math.abs(gx) <= 1 && gy >= 4 && gy <= 8;
      if (inKeyholeCircle || inKeyholeSlot) continue;

      const isBorder = Math.abs(gx) >= 9 || gy <= -1 || gy >= 11;
      for (let gz = -1; gz <= 1; gz++) {
        if (!isBorder && gz === 0) continue;
        pts.push({
          x: gx * step,
          y: gy * step + 10,
          z: gz * step * 1.4,
          size: 3.4,
          tone:
            gz === 1 && Math.abs(gx) <= 2 && gy >= 1 && gy <= 9
              ? "accent"
              : isBorder
              ? "secondary"
              : "primary",
        });
      }
    }
  }

  // Shackle arch
  for (let gx = -7; gx <= 7; gx++) {
    for (let gy = -14; gy <= -3; gy++) {
      const dist = Math.hypot(gx, gy + 7.5);
      const inArch = gy <= -7.5 ? dist >= 4.2 && dist <= 7.2 : Math.abs(gx) >= 4.2 && Math.abs(gx) <= 7.0;
      if (!inArch) continue;
      for (const gz of [-0.6, 0.6]) {
        pts.push({
          x: gx * step,
          y: gy * step + 10,
          z: gz * step * 1.4,
          size: 3.3,
          tone: "accent",
        });
      }
    }
  }

  return normalizePoints(pts, 101);
}

function buildAlertPoints(): ShapePoint[] {
  const pts: ShapePoint[] = [];
  const step = 6.4;

  for (let gy = -13; gy <= 11; gy++) {
    const t = (gy + 13) / 24;
    const halfSpan = Math.round(t * 13);
    for (let gx = -halfSpan; gx <= halfSpan; gx++) {
      const distEdge = halfSpan - Math.abs(gx);
      const isBottomBorder = gy >= 9;
      const isSideBorder = distEdge <= 1.8;
      const isBorder = isBottomBorder || isSideBorder;

      // Exclamation mark inside
      const inBangBar = Math.abs(gx) <= 1 && gy >= -6 && gy <= 2;
      const inBangDot = Math.abs(gx) <= 1 && gy >= 5 && gy <= 7;
      if (!isBorder && !inBangBar && !inBangDot) continue;

      for (const gz of [-0.8, 0.8]) {
        pts.push({
          x: gx * step,
          y: gy * step + 6,
          z: gz * step * 1.3,
          size: 3.4,
          tone: inBangBar || inBangDot ? "accent" : isBorder ? "primary" : "secondary",
        });
      }
    }
  }

  return normalizePoints(pts, 202);
}

function buildHourglassPoints(): ShapePoint[] {
  const pts: ShapePoint[] = [];
  const step = 6.2;

  for (let gy = -13; gy <= 13; gy++) {
    const absY = Math.abs(gy);
    const isCap = absY >= 11;
    const outerSpan = isCap ? 10 : Math.max(2, Math.round((absY / 11) * 9.5));
    for (let gx = -outerSpan; gx <= outerSpan; gx++) {
      const isWall = isCap || Math.abs(gx) >= outerSpan - 1.5;
      const isTopSand = gy >= -7 && gy <= -2 && Math.abs(gx) <= Math.max(0, outerSpan - 2.5);
      const isTrickle = Math.abs(gx) === 0 && gy > -2 && gy < 5;
      const isBottomSand = gy >= 5 && gy <= 10 && Math.abs(gx) <= Math.max(1, outerSpan - 2.2);

      if (!isWall && !isTopSand && !isTrickle && !isBottomSand) continue;

      const zSpan = isWall ? [-0.8, 0.8] : [0];
      for (const gz of zSpan) {
        pts.push({
          x: gx * step,
          y: gy * step,
          z: gz * step * 1.3,
          size: isTrickle || isTopSand || isBottomSand ? 2.9 : 3.4,
          tone: isTrickle || isTopSand || isBottomSand ? "accent" : isCap ? "secondary" : "primary",
        });
      }
    }
  }

  return normalizePoints(pts, 303);
}

function buildBlockedPoints(): ShapePoint[] {
  const pts: ShapePoint[] = [];
  const step = 6.3;

  for (let gy = -12; gy <= 12; gy++) {
    for (let gx = -12; gx <= 12; gx++) {
      const r = Math.hypot(gx, gy);
      const onRing = r >= 9.2 && r <= 12.2;
      const onCross =
        r < 9.2 && (Math.abs(gx - gy) <= 1.4 || Math.abs(gx + gy) <= 1.4);
      if (!onRing && !onCross) continue;

      for (const gz of [-0.75, 0.75]) {
        pts.push({
          x: gx * step,
          y: gy * step,
          z: gz * step * 1.3,
          size: 3.4,
          tone: onCross ? "accent" : r > 10.7 ? "secondary" : "primary",
        });
      }
    }
  }

  return normalizePoints(pts, 404);
}

const SHAPE_BANK: Record<ShapeKind, ShapePoint[]> = {
  lock: buildLockPoints(),
  alert: buildAlertPoints(),
  hourglass: buildHourglassPoints(),
  blocked: buildBlockedPoints(),
};

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function infernoColor(
  base: [number, number, number],
  heat: number,
  seed: number
): [number, number, number] {
  if (heat <= 0.01) return base;
  const flicker = 0.85 + Math.sin(seed * 12) * 0.15;
  const h = Math.min(1, heat * flicker);
  // Blend base -> fiery orange -> incandescent gold/white
  if (h < 0.55) {
    const k = h / 0.55;
    return [
      lerp(base[0], 255, k),
      lerp(base[1], 115, k),
      lerp(base[2], 18, k),
    ];
  }
  const k = (h - 0.55) / 0.45;
  return [
    255,
    lerp(115, 238, k),
    lerp(18, 175, k),
  ];
}

interface SpatialVoxelCanvasProps {
  preset: ThemePreset;
  shape: ShapeKind;
  onPhaseChange?: (phase: VoxelPhase) => void;
  onHeatChange?: (heat: number) => void;
  onCycleShape?: () => void;
  onSandBurst?: () => void;
  onSnap?: () => void;
}

export default function SpatialVoxelCanvas({
  preset,
  shape,
  onPhaseChange,
  onHeatChange,
  onCycleShape,
  onSandBurst,
  onSnap,
}: SpatialVoxelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetRef = useRef<ThemePreset>(preset);
  presetRef.current = preset;

  const shapeRef = useRef<ShapeKind>(shape);
  const pixelsRef = useRef<SandPixel[] | null>(null);

  const callbacksRef = useRef({
    onPhaseChange,
    onHeatChange,
    onCycleShape,
    onSandBurst,
    onSnap,
  });
  callbacksRef.current = {
    onPhaseChange,
    onHeatChange,
    onCycleShape,
    onSandBurst,
    onSnap,
  };

  // Update home targets smoothly whenever shape prop changes
  useEffect(() => {
    shapeRef.current = shape;
    const pixels = pixelsRef.current;
    if (!pixels) return;
    const targets = SHAPE_BANK[shape];
    for (let i = 0; i < TARGET_SHAPE_POINTS; i++) {
      const pt = targets[i];
      const p = pixels[i];
      if (!pt || !p) continue;
      p.hx = pt.x;
      p.hy = pt.y;
      p.hz = pt.z;
      p.size = pt.size;
      p.tone = pt.tone;
      // Give subtle outward impulse on manual morph
      p.vx += (Math.random() - 0.5) * 3.5;
      p.vy += (Math.random() - 0.5) * 3.5;
      p.vz += (Math.random() - 0.5) * 3.5;
    }
  }, [shape]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const rng = mulberry32(777);
    const initialPoints = SHAPE_BANK[shapeRef.current];
    const pixels: SandPixel[] = [];

    for (let i = 0; i < TARGET_SHAPE_POINTS; i++) {
      const pt = initialPoints[i];
      pixels.push({
        hx: pt.x,
        hy: pt.y,
        hz: pt.z,
        x: pt.x,
        y: pt.y,
        z: pt.z,
        vx: 0,
        vy: 0,
        vz: 0,
        prevSx: 0,
        prevSy: 0,
        hasPrev: false,
        size: pt.size,
        tone: pt.tone,
        seed: rng(),
        orbitAngle: rng() * Math.PI * 2,
        orbitRadius: 50 + rng() * 190,
        isAmbient: false,
      });
    }

    for (let i = 0; i < AMBIENT_DUST_COUNT; i++) {
      const angle = rng() * Math.PI * 2;
      const rad = 165 + rng() * 170;
      const hx = Math.cos(angle) * rad;
      const hy = (rng() - 0.5) * 260;
      const hz = Math.sin(angle) * 160;
      pixels.push({
        hx,
        hy,
        hz,
        x: hx,
        y: hy,
        z: hz,
        vx: 0,
        vy: 0,
        vz: 0,
        prevSx: 0,
        prevSy: 0,
        hasPrev: false,
        size: 1.8 + rng() * 1.6,
        tone: i % 4 === 0 ? "accent" : i % 2 === 0 ? "primary" : "secondary",
        seed: rng(),
        orbitAngle: angle,
        orbitRadius: rad,
        isAmbient: true,
      });
    }

    pixelsRef.current = pixels;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };
    resize();

    const pointer = {
      x: width * 0.5,
      y: height * 0.5,
      prevX: width * 0.5,
      prevY: height * 0.5,
      vx: 0,
      vy: 0,
      nx: 0,
      ny: 0,
      active: false,
      down: false,
      holdMs: 0,
    };

    // Dry sand ripple shock-front (no oscillating waves)
    const sandRipple = {
      active: false,
      x: 0,
      y: 0,
      radius: 0,
      alpha: 0,
    };

    let currentPhase: VoxelPhase = "idle";
    let lastReportedHeat = -1;
    let snapTimer = 0;
    let rotY = 0.2;
    let rotX = -0.1;
    let lastTime = performance.now();
    let rafId = 0;
    let isPaused = false;

    const setPhase = (next: VoxelPhase) => {
      if (currentPhase !== next) {
        currentPhase = next;
        callbacksRef.current.onPhaseChange?.(next);
      }
    };

    const reportHeat = (heat: number) => {
      const quantized = Math.round(heat * 20) / 20;
      if (quantized !== lastReportedHeat) {
        lastReportedHeat = quantized;
        callbacksRef.current.onHeatChange?.(quantized);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.prevX = pointer.x;
      pointer.prevY = pointer.y;
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.vx = Math.max(-24, Math.min(24, pointer.x - pointer.prevX));
      pointer.vy = Math.max(-24, Math.min(24, pointer.y - pointer.prevY));
      pointer.nx = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointer.ny = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.active = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("[data-interactive-ui='true']")) return;

      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.prevX = e.clientX;
      pointer.prevY = e.clientY;
      pointer.nx = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointer.ny = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.active = true;
      pointer.down = true;
      pointer.holdMs = 0;

      // Trigger dry granular sand ripple expanding outward once
      sandRipple.active = true;
      sandRipple.x = e.clientX;
      sandRipple.y = e.clientY;
      sandRipple.radius = 6;
      sandRipple.alpha = 1;

      setPhase("sand");
      callbacksRef.current.onSandBurst?.();
    };

    const handlePointerUp = () => {
      if (pointer.down && pointer.holdMs > 180) {
        snapTimer = 500;
        setPhase("snap");
        reportHeat(0);
        callbacksRef.current.onSnap?.();
        callbacksRef.current.onCycleShape?.();
      }
      pointer.down = false;
      pointer.holdMs = 0;
    };

    const handleVisibility = () => {
      isPaused = document.hidden;
      if (!isPaused) {
        lastTime = performance.now();
      }
    };

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);
    document.addEventListener("visibilitychange", handleVisibility);

    const renderFrame = (now: number) => {
      rafId = requestAnimationFrame(renderFrame);
      if (isPaused) return;

      const dt = Math.min(40, now - lastTime);
      const dtSec = dt * 0.001;
      lastTime = now;
      const t = now * 0.001;

      let heat = 0;
      const isInferno = pointer.down && pointer.holdMs > 160;

      if (pointer.down) {
        pointer.holdMs += dt;
        if (pointer.holdMs > 160) {
          const holdSec = (pointer.holdMs - 160) * 0.001;
          heat = Math.min(1, holdSec / 2.6);
          setPhase("inferno");
          reportHeat(heat);
        }
      } else {
        reportHeat(0);
        if (snapTimer > 0) {
          snapTimer = Math.max(0, snapTimer - dt);
          if (snapTimer === 0 && !sandRipple.active) {
            setPhase("idle");
          }
        } else if (!sandRipple.active) {
          setPhase("idle");
        }
      }

      // Advance dry sand shock-front (single expanding ring, no back-and-forth wave)
      if (sandRipple.active) {
        sandRipple.radius += dtSec * 520;
        sandRipple.alpha -= dtSec * 2.1;
        if (sandRipple.alpha <= 0) {
          sandRipple.active = false;
          sandRipple.alpha = 0;
        }
      }

      // Decay pointer velocity
      pointer.vx *= 0.8;
      pointer.vy *= 0.8;

      const idleSpin = prefersReducedMotion ? 0 : Math.sin(t * 0.5) * 0.16;
      const targetRotY = pointer.nx * 0.65 + idleSpin;
      const targetRotX = -pointer.ny * 0.4 - 0.08;
      rotY += (targetRotY - rotY) * 0.07;
      rotX += (targetRotX - rotX) * 0.07;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      const originX = width >= 1024 ? width * 0.72 : width * 0.5;
      const originY = width >= 1024 ? height * 0.48 : height * 0.28;
      const scaleFactor = width < 640 ? 0.74 : width < 1024 ? 0.88 : 1.08;
      const focal = 560;

      const palette = PALETTES[presetRef.current];
      const holdSec = isInferno ? (pointer.holdMs - 160) * 0.001 : 0;
      // Exponential-like angular speed ramp on hold ("like inferno")
      const infernoOmega = isInferno
        ? Math.min(26, 2.2 + holdSec * 5.2 + holdSec * holdSec * 1.6)
        : 0;

      const projected: Array<{
        sx: number;
        sy: number;
        prevSx: number;
        prevSy: number;
        hasStreak: boolean;
        depth: number;
        size: number;
        rgb: [number, number, number];
        alpha: number;
      }> = [];

      for (let i = 0; i < pixels.length; i++) {
        const p = pixels[i];

        if (isInferno) {
          // Swirl faster and faster with hold duration into an inferno vortex
          const spinRate = infernoOmega * (0.75 + p.seed * 0.7);
          p.orbitAngle += spinRate * dtSec;
          const expand = 1 + heat * 1.35 + Math.sin(t * 6 + p.seed * 10) * 0.18;
          const rad = (p.isAmbient ? p.orbitRadius * 1.1 : p.orbitRadius) * expand;
          const tx = Math.cos(p.orbitAngle) * rad;
          const tz = Math.sin(p.orbitAngle) * rad;
          const flameLift =
            Math.sin(p.orbitAngle * 2 + p.seed * 6) * (65 + heat * 90) -
            heat * 32 * p.seed;

          p.vx += (tx - p.x) * (0.06 + heat * 0.08);
          p.vy += (flameLift - p.y) * (0.06 + heat * 0.08);
          p.vz += (tz - p.z) * (0.06 + heat * 0.08);
          p.vx *= 0.84;
          p.vy *= 0.84;
          p.vz *= 0.84;
        } else {
          const drift =
            prefersReducedMotion || !p.isAmbient
              ? 0
              : Math.sin(t * 1.1 + p.seed * 6.28) * 6;
          const tx = p.hx;
          const ty = p.hy + drift;
          const tz = p.hz;

          // Dry sand settling spring + high granular damping
          p.vx += (tx - p.x) * 0.11;
          p.vy += (ty - p.y) * 0.11;
          p.vz += (tz - p.z) * 0.11;
          p.vx *= 0.79;
          p.vy *= 0.79;
          p.vz *= 0.79;
        }

        p.x += p.vx;
        p.y += p.vy;
        p.z += p.vz;

        // 3D rotation
        const rx1 = p.x * cosY - p.z * sinY;
        const rz1 = p.x * sinY + p.z * cosY;
        const ry2 = p.y * cosX - rz1 * sinX;
        const rz2 = p.y * sinX + rz1 * cosX;

        const zCam = rz2 + 420;
        if (zCam < 40) {
          p.hasPrev = false;
          continue;
        }

        const perspective = (focal / zCam) * scaleFactor;
        const sx = originX + rx1 * perspective;
        const sy = originY + ry2 * perspective;

        // Dry sand brush when moving cursor near pixels
        if (pointer.active && !isInferno) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 88 && dist > 0.1) {
            const strength = ((88 - dist) / 88) * (0.55 + p.seed * 0.85);
            const nx = dx / dist;
            const ny = dy / dist;
            p.vx += (nx * 1.4 + pointer.vx * 0.14) * strength;
            p.vy += (ny * 1.4 + pointer.vy * 0.14 + 0.18) * strength;
            p.vz += (p.seed - 0.5) * 1.6 * strength;
          }
        }

        // Single expanding granular sand ripple on click/tap (NO sine oscillation)
        if (sandRipple.active) {
          const rdx = sx - sandRipple.x;
          const rdy = sy - sandRipple.y;
          const rDist = Math.hypot(rdx, rdy);
          const band = Math.abs(rDist - sandRipple.radius);
          if (band < 32 && rDist > 0.1) {
            const falloff = (1 - band / 32) * sandRipple.alpha;
            const grainJitter = 0.6 + p.seed * 0.9;
            p.vx += (rdx / rDist) * falloff * 5.2 * grainJitter;
            p.vy += ((rdy / rDist) * 5.2 + 0.8) * falloff * grainJitter;
            p.vz += (p.seed - 0.5) * 6.5 * falloff;
          }
        }

        const baseRgb = palette[p.tone];
        const rgb = infernoColor(baseRgb, heat, p.seed);
        const depthAlpha = Math.max(
          0.2,
          Math.min(0.98, 1 - (rz2 + 130) / 560)
        );
        const hasStreak = isInferno && heat > 0.15 && p.hasPrev;

        projected.push({
          sx,
          sy,
          prevSx: p.prevSx,
          prevSy: p.prevSy,
          hasStreak,
          depth: rz2,
          size: Math.max(1.5, p.size * perspective),
          rgb,
          alpha: p.isAmbient ? depthAlpha * 0.55 : depthAlpha,
        });

        p.prevSx = sx;
        p.prevSy = sy;
        p.hasPrev = true;
      }

      projected.sort((a, b) => b.depth - a.depth);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Subtle dry sand ripple ring indicator
      if (sandRipple.active) {
        ctx.strokeStyle = `rgba(255, 255, 255, ${(sandRipple.alpha * 0.16).toFixed(3)})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(sandRipple.x, sandRipple.y, sandRipple.radius, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Draw crisp micro-pixels + optional inferno ember trails
      for (let i = 0; i < projected.length; i++) {
        const c = projected[i];
        const r = Math.min(255, Math.round(c.rgb[0]));
        const g = Math.min(255, Math.round(c.rgb[1]));
        const b = Math.min(255, Math.round(c.rgb[2]));

        if (c.hasStreak) {
          ctx.strokeStyle = `rgba(${r}, ${g}, ${b}, ${(c.alpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = Math.max(1, c.size * 0.72);
          ctx.beginPath();
          ctx.moveTo(c.prevSx, c.prevSy);
          ctx.lineTo(c.sx, c.sy);
          ctx.stroke();
        }

        // Main micro-pixel body
        ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${c.alpha.toFixed(3)})`;
        const half = c.size * 0.5;
        ctx.fillRect(c.sx - half, c.sy - half, c.size, c.size);

        // Crisp 1px top highlight bevel for subtle 3D pixel depth
        if (c.size >= 2.6) {
          const hr = Math.min(255, Math.round(r * 1.25));
          const hg = Math.min(255, Math.round(g * 1.25));
          const hb = Math.min(255, Math.round(b * 1.25));
          ctx.fillStyle = `rgba(${hr}, ${hg}, ${hb}, ${(c.alpha * 0.85).toFixed(3)})`;
          ctx.fillRect(c.sx - half, c.sy - half, c.size, Math.max(0.9, c.size * 0.28));
        }
      }
    };

    rafId = requestAnimationFrame(renderFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none select-none"
    />
  );
}
