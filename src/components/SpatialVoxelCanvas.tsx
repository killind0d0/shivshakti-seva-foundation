"use client";

import React, { useEffect, useRef } from "react";

export type ThemePreset = "crimson" | "amber" | "cyber" | "frost";
export type VoxelPhase = "idle" | "ripple" | "shatter" | "snap";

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

interface Voxel {
  hx: number;
  hy: number;
  hz: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  size: number;
  tone: "primary" | "secondary" | "accent";
  seed: number;
}

interface SpatialVoxelCanvasProps {
  preset: ThemePreset;
  onPhaseChange?: (phase: VoxelPhase) => void;
  onPulse?: () => void;
  onSnap?: () => void;
}

function buildVoxelField(): Voxel[] {
  const voxels: Voxel[] = [];
  const step = 22;

  // 3D Padlock body (hollowed front/back layers for volumetric depth)
  for (let gx = -3; gx <= 3; gx++) {
    for (let gy = -1; gy <= 3; gy++) {
      for (let gz = -1; gz <= 1; gz++) {
        const isEdge = Math.abs(gx) === 3 || gy === -1 || gy === 3 || Math.abs(gz) === 1;
        if (!isEdge) continue;
        // Keyhole cutout on front face
        if (gz === 1 && gx === 0 && (gy === 1 || gy === 2)) continue;

        voxels.push({
          hx: gx * step,
          hy: gy * step + 18,
          hz: gz * step,
          x: gx * step,
          y: gy * step + 18,
          z: gz * step,
          vx: 0,
          vy: 0,
          vz: 0,
          size: 16,
          tone: gz === 1 && Math.abs(gx) <= 1 && gy === 0 ? "accent" : Math.abs(gx) === 3 ? "secondary" : "primary",
          seed: Math.random() * Math.PI * 2,
        });
      }
    }
  }

  // 3D Padlock shackle arch
  const shackleCoords: Array<[number, number]> = [
    [-2, -2],
    [-2, -3],
    [-2, -4],
    [-1, -5],
    [0, -5],
    [1, -5],
    [2, -4],
    [2, -3],
    [2, -2],
  ];
  for (const [gx, gy] of shackleCoords) {
    voxels.push({
      hx: gx * step,
      hy: gy * step + 18,
      hz: 0,
      x: gx * step,
      y: gy * step + 18,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 15,
      tone: "accent",
      seed: Math.random() * Math.PI * 2,
    });
  }

  // Orbiting spatial field cubes in outer depth ring
  for (let i = 0; i < 64; i++) {
    const angle = (i / 64) * Math.PI * 2 * 2.4;
    const radius = 190 + (i % 5) * 44;
    const hx = Math.cos(angle) * radius;
    const hy = Math.sin(angle * 0.7) * (120 + (i % 4) * 34);
    const hz = Math.sin(angle) * 150 - 40;
    voxels.push({
      hx,
      hy,
      hz,
      x: hx,
      y: hy,
      z: hz,
      vx: 0,
      vy: 0,
      vz: 0,
      size: 7 + (i % 4) * 2.5,
      tone: i % 5 === 0 ? "accent" : i % 2 === 0 ? "primary" : "secondary",
      seed: Math.random() * Math.PI * 2,
    });
  }

  return voxels;
}

function shadeRgb(rgb: [number, number, number], factor: number, alpha: number): string {
  const r = Math.min(255, Math.max(0, Math.round(rgb[0] * factor)));
  const g = Math.min(255, Math.max(0, Math.round(rgb[1] * factor)));
  const b = Math.min(255, Math.max(0, Math.round(rgb[2] * factor)));
  return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
}

export default function SpatialVoxelCanvas({
  preset,
  onPhaseChange,
  onPulse,
  onSnap,
}: SpatialVoxelCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const presetRef = useRef<ThemePreset>(preset);
  presetRef.current = preset;

  const callbacksRef = useRef({ onPhaseChange, onPulse, onSnap });
  callbacksRef.current = { onPhaseChange, onPulse, onSnap };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const voxels = buildVoxelField();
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
      nx: 0,
      ny: 0,
      active: false,
      down: false,
      holdMs: 0,
    };

    let rippleStrength = 0;
    let rippleX = 0;
    let rippleY = 0;
    let currentPhase: VoxelPhase = "idle";
    let snapTimer = 0;
    let rotY = 0.25;
    let rotX = -0.15;
    let targetRotY = 0.25;
    let targetRotX = -0.15;
    let lastTime = performance.now();
    let rafId = 0;
    let isPaused = false;

    const setPhase = (next: VoxelPhase) => {
      if (currentPhase !== next) {
        currentPhase = next;
        callbacksRef.current.onPhaseChange?.(next);
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.nx = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointer.ny = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.active = true;
    };

    const handlePointerDown = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest("[data-interactive-ui='true']")) return;

      pointer.x = e.clientX;
      pointer.y = e.clientY;
      pointer.nx = (e.clientX / Math.max(1, width)) * 2 - 1;
      pointer.ny = (e.clientY / Math.max(1, height)) * 2 - 1;
      pointer.active = true;
      pointer.down = true;
      pointer.holdMs = 0;

      rippleStrength = 1;
      rippleX = e.clientX;
      rippleY = e.clientY;
      setPhase("ripple");
      callbacksRef.current.onPulse?.();
    };

    const handlePointerUp = () => {
      if (pointer.down && pointer.holdMs > 240) {
        snapTimer = 550;
        setPhase("snap");
        callbacksRef.current.onSnap?.();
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

      const dt = Math.min(48, now - lastTime);
      lastTime = now;
      const t = now * 0.001;

      if (pointer.down) {
        pointer.holdMs += dt;
        if (pointer.holdMs > 220) {
          setPhase("shatter");
        }
      } else if (snapTimer > 0) {
        snapTimer = Math.max(0, snapTimer - dt);
        if (snapTimer === 0 && rippleStrength < 0.08) {
          setPhase("idle");
        }
      } else if (rippleStrength < 0.08) {
        setPhase("idle");
      }

      rippleStrength *= Math.pow(0.92, dt / 16);

      // Smooth 3D camera rotation reacting to cursor
      const idleSpin = prefersReducedMotion ? 0 : Math.sin(t * 0.45) * 0.16;
      targetRotY = pointer.nx * 0.68 + idleSpin;
      targetRotX = -pointer.ny * 0.42 - 0.1;
      rotY += (targetRotY - rotY) * 0.07;
      rotX += (targetRotX - rotX) * 0.07;

      const cosY = Math.cos(rotY);
      const sinY = Math.sin(rotY);
      const cosX = Math.cos(rotX);
      const sinX = Math.sin(rotX);

      // Center sculpture cleanly in upper-right on desktop, upper-center on mobile
      const originX = width >= 1024 ? width * 0.72 : width * 0.5;
      const originY = width >= 1024 ? height * 0.46 : height * 0.25;
      const scaleFactor = width < 640 ? 0.72 : width < 1024 ? 0.85 : 1.05;
      const focal = 560;

      const palette = PALETTES[presetRef.current];
      const isShattering = pointer.down && pointer.holdMs > 220;

      const projected: Array<{
        sx: number;
        sy: number;
        depth: number;
        size: number;
        rgb: [number, number, number];
        alpha: number;
      }> = [];

      for (let i = 0; i < voxels.length; i++) {
        const v = voxels[i];

        if (isShattering) {
          // Swirling 3D vortex scatter while held
          const swirlAngle = t * 3.2 + v.seed;
          const swirlRadius = 150 + Math.sin(v.seed * 3 + t * 2) * 110;
          const tx = Math.cos(swirlAngle) * swirlRadius;
          const ty = Math.sin(swirlAngle * 1.3) * swirlRadius * 0.75;
          const tz = Math.sin(swirlAngle + v.seed) * 180;
          v.vx += (tx - v.x) * 0.045;
          v.vy += (ty - v.y) * 0.045;
          v.vz += (tz - v.z) * 0.045;
          v.vx *= 0.86;
          v.vy *= 0.86;
          v.vz *= 0.86;
        } else {
          // Spring back to home 3D coordinate
          const floatOffset = prefersReducedMotion
            ? 0
            : Math.sin(t * 1.4 + v.seed) * 4;
          const tx = v.hx;
          const ty = v.hy + floatOffset;
          const tz = v.hz;

          v.vx += (tx - v.x) * 0.11;
          v.vy += (ty - v.y) * 0.11;
          v.vz += (tz - v.z) * 0.11;
          v.vx *= 0.78;
          v.vy *= 0.78;
          v.vz *= 0.78;
        }

        v.x += v.vx;
        v.y += v.vy;
        v.z += v.vz;

        // 3D rotation around Y then X
        const rx1 = v.x * cosY - v.z * sinY;
        const rz1 = v.x * sinY + v.z * cosY;
        const ry2 = v.y * cosX - rz1 * sinX;
        const rz2 = v.y * sinX + rz1 * cosX;

        const zCam = rz2 + 420;
        if (zCam < 40) continue;

        const perspective = (focal / zCam) * scaleFactor;
        let sx = originX + rx1 * perspective;
        let sy = originY + ry2 * perspective;

        // Cursor parting force in screen space
        if (pointer.active && !isShattering) {
          const dx = sx - pointer.x;
          const dy = sy - pointer.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 130 && dist > 0.1) {
            const push = ((130 - dist) / 130) * 26;
            sx += (dx / dist) * push;
            sy += (dy / dist) * push;
          }
        }

        // Click shockwave ripple
        if (rippleStrength > 0.05) {
          const rdx = sx - rippleX;
          const rdy = sy - rippleY;
          const rDist = Math.hypot(rdx, rdy);
          const wave = Math.sin(rDist * 0.04 - (1 - rippleStrength) * 14);
          const amp = rippleStrength * 18 * Math.exp(-rDist * 0.003);
          if (rDist > 0.1) {
            sx += (rdx / rDist) * wave * amp;
            sy += (rdy / rDist) * wave * amp;
          }
        }

        const depthAlpha = Math.max(0.18, Math.min(0.98, 1 - (rz2 + 120) / 560));
        projected.push({
          sx,
          sy,
          depth: rz2,
          size: v.size * perspective,
          rgb: palette[v.tone],
          alpha: depthAlpha,
        });
      }

      // Painter's algorithm sort (back to front)
      projected.sort((a, b) => b.depth - a.depth);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      // Draw shaded isometric/perspective cubes
      for (let i = 0; i < projected.length; i++) {
        const c = projected[i];
        const half = c.size * 0.5;
        const iso = c.size * 0.28;

        // Top face (brightest)
        ctx.fillStyle = shadeRgb(c.rgb, 1.25, c.alpha);
        ctx.beginPath();
        ctx.moveTo(c.sx, c.sy - half - iso);
        ctx.lineTo(c.sx + half, c.sy - half * 0.5 - iso * 0.2);
        ctx.lineTo(c.sx, c.sy - half * 0.05 + iso * 0.5);
        ctx.lineTo(c.sx - half, c.sy - half * 0.5 - iso * 0.2);
        ctx.closePath();
        ctx.fill();

        // Left face (medium)
        ctx.fillStyle = shadeRgb(c.rgb, 0.88, c.alpha);
        ctx.beginPath();
        ctx.moveTo(c.sx - half, c.sy - half * 0.5 - iso * 0.2);
        ctx.lineTo(c.sx, c.sy - half * 0.05 + iso * 0.5);
        ctx.lineTo(c.sx, c.sy + half * 0.85 + iso * 0.5);
        ctx.lineTo(c.sx - half, c.sy + half * 0.4 - iso * 0.2);
        ctx.closePath();
        ctx.fill();

        // Right face (shadowed)
        ctx.fillStyle = shadeRgb(c.rgb, 0.58, c.alpha);
        ctx.beginPath();
        ctx.moveTo(c.sx + half, c.sy - half * 0.5 - iso * 0.2);
        ctx.lineTo(c.sx, c.sy - half * 0.05 + iso * 0.5);
        ctx.lineTo(c.sx, c.sy + half * 0.85 + iso * 0.5);
        ctx.lineTo(c.sx + half, c.sy + half * 0.4 - iso * 0.2);
        ctx.closePath();
        ctx.fill();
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
