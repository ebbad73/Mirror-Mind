"use client";

import { useEffect, useRef, useState } from "react";
import { BrainCircuit, CheckCircle2, Cpu, Sparkles } from "lucide-react";

type Spark = {
  x: number;
  y: number;
  radius: number;
  speed: number;
  angle: number;
};

const visibleParticles = [
  [42, 28],
  [51, 20],
  [59, 31],
  [36, 43],
  [66, 44],
  [48, 52],
  [55, 58],
  [43, 64],
  [62, 68],
  [30, 55],
  [72, 57],
  [38, 74],
  [69, 78],
  [46, 82],
  [56, 86],
  [24, 36],
  [76, 35],
  [28, 70],
  [81, 72],
  [33, 24],
  [70, 22],
  [21, 52],
  [84, 50],
  [50, 34]
];

type IntroPhase = "checking" | "visible" | "fading" | "hidden";

const INTRO_STORAGE_KEY = "mirrormind:intro:v2";

export function StartupExperience() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<IntroPhase>("checking");

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const alreadySeen = window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "seen";

    if (alreadySeen) {
      setPhase("hidden");
      return;
    }

    window.sessionStorage.setItem(INTRO_STORAGE_KEY, "seen");
    setPhase("visible");

    const fadeAfter = reducedMotion ? 650 : 3600;
    const hideAfter = reducedMotion ? 950 : 4400;
    const fadeTimer = window.setTimeout(() => setPhase("fading"), fadeAfter);
    const hideTimer = window.setTimeout(() => setPhase("hidden"), hideAfter);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, []);

  useEffect(() => {
    if (phase !== "visible" && phase !== "fading") return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;
    const surface = canvas;
    const ctx = context;

    let frame = 0;
    let width = 0;
    let height = 0;
    let sparks: Spark[] = [];

    function resize() {
      const ratio = window.devicePixelRatio || 1;
      width = window.innerWidth;
      height = window.innerHeight;
      surface.width = Math.floor(width * ratio);
      surface.height = Math.floor(height * ratio);
      surface.style.width = `${width}px`;
      surface.style.height = `${height}px`;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      const count = Math.min(130, Math.max(72, Math.floor(width / 12)));
      sparks = Array.from({ length: count }, () => ({
        x: width / 2 + (Math.random() - 0.5) * width * 0.72,
        y: height / 2 + (Math.random() - 0.5) * height * 0.56,
        radius: 1.4 + Math.random() * 2.8,
        speed: 0.42 + Math.random() * 1.55,
        angle: Math.random() * Math.PI * 2
      }));
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const centerX = width / 2;
      const centerY = height / 2;

      const pulse = 0.5 + Math.sin(Date.now() / 260) * 0.5;
      ctx.beginPath();
      ctx.strokeStyle = `rgba(34, 211, 238, ${0.12 + pulse * 0.08})`;
      ctx.lineWidth = 1;
      ctx.arc(centerX, centerY, 82 + pulse * 18, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.strokeStyle = "rgba(167, 243, 208, 0.12)";
      ctx.lineWidth = 1;
      ctx.arc(centerX, centerY, 132 - pulse * 12, 0, Math.PI * 2);
      ctx.stroke();

      for (const spark of sparks) {
        spark.angle += 0.008;
        spark.x += Math.cos(spark.angle) * spark.speed;
        spark.y += Math.sin(spark.angle) * spark.speed * 0.72;

        const dx = spark.x - centerX;
        const dy = spark.y - centerY;
        const distance = Math.hypot(dx, dy);
        if (distance > Math.max(width, height) * 0.46) {
          spark.x = centerX + (Math.random() - 0.5) * 80;
          spark.y = centerY + (Math.random() - 0.5) * 80;
        }

        ctx.beginPath();
        ctx.fillStyle = "rgba(191, 250, 255, 0.92)";
        ctx.arc(spark.x, spark.y, spark.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      for (let index = 0; index < sparks.length; index += 1) {
        const spark = sparks[index];
        const dx = spark.x - centerX;
        const dy = spark.y - centerY;
        const distance = Math.hypot(dx, dy);
        if (distance < 280) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(34, 211, 238, ${(1 - distance / 280) * 0.28})`;
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(spark.x, spark.y);
          ctx.stroke();
        }
      }

      frame = window.requestAnimationFrame(draw);
    }

    resize();
    draw();
    window.addEventListener("resize", resize);

    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
    };
  }, [phase]);

  if (phase === "checking" || phase === "hidden") return null;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-[80] grid place-items-center overflow-hidden bg-[#030711] text-white ${
        phase === "fading" ? "animate-[introExit_760ms_ease-in_forwards]" : ""
      }`}
    >
      <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(18,24,38,0.92),rgba(5,8,15,0.98)_42%,rgba(4,18,18,0.94))]" />
      <div className="absolute inset-0 bg-analysis-grid bg-[length:34px_34px] opacity-30 [mask-image:linear-gradient(to_bottom,black,transparent_92%)]" />
      <div className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-cyan-200/35 to-transparent" />
      <div className="absolute inset-y-0 left-1/2 w-px bg-gradient-to-b from-transparent via-emerald-200/20 to-transparent" />
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0" />
      <div aria-hidden="true" className="absolute inset-0">
        {visibleParticles.map(([left, top], index) => (
          <span
            key={`${left}-${top}`}
            className="absolute h-1.5 w-1.5 rounded-full bg-cyan-100 shadow-[0_0_18px_rgba(125,249,255,0.95)]"
            style={{
              left: `${left}%`,
              top: `${top}%`,
              animation: `startupParticleFloat ${2.4 + (index % 5) * 0.32}s ease-in-out ${
                index * 70
              }ms infinite alternate`
            }}
          />
        ))}
      </div>
      <div className="relative z-10 flex w-[min(92vw,520px)] flex-col items-center gap-6 px-6 text-center">
        <div className="relative grid h-28 w-28 place-items-center">
          <div className="absolute inset-0 rounded-full border border-cyan-200/35 animate-[neuralRing_3.2s_ease-in-out_infinite]" />
          <div className="absolute inset-3 rounded-full border border-emerald-200/20 animate-[neuralRing_2.4s_ease-in-out_infinite_reverse]" />
          <div className="absolute inset-6 rounded-full border border-white/10" />
          <div className="relative flex h-16 w-16 items-center justify-center rounded-md border border-cyan-200/45 bg-cyan-100/12 shadow-[0_0_92px_rgba(34,211,238,0.35)] backdrop-blur">
            <BrainCircuit className="h-8 w-8 text-cyan-100" />
          </div>
        </div>
        <div>
          <div className="mb-3 inline-flex items-center gap-2 rounded-sm border border-white/10 bg-white/[0.06] px-3 py-1 text-xs text-cyan-100 shadow-[0_10px_40px_rgba(0,0,0,0.22)] backdrop-blur">
            <Sparkles className="h-3.5 w-3.5" />
            Cognitive engine online
          </div>
          <p className="text-3xl font-semibold tracking-normal sm:text-4xl">MirrorMind</p>
          <p className="mt-3 text-sm leading-6 text-slate-300">
            Calibrating claims, evidence, empathy, and counterarguments.
          </p>
          <div className="mt-6 overflow-hidden rounded-md border border-white/10 bg-black/30 p-3 shadow-[0_20px_90px_rgba(0,0,0,0.32)]">
            <div className="mb-3 flex items-center justify-between text-xs text-slate-300">
              <span className="flex items-center gap-2">
                <Cpu className="h-3.5 w-3.5 text-cyan-100" />
                Reasoning matrix
              </span>
              <span>initializing</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
              <div className="h-full w-full origin-left animate-[introLoad_3.45s_cubic-bezier(.22,1,.36,1)_forwards] bg-gradient-to-r from-cyan-200 via-emerald-200 to-amber-100" />
            </div>
            <div className="mt-3 grid gap-2 text-left text-xs text-slate-300 sm:grid-cols-3">
              {["Map structure", "Find sources", "Balance lens"].map((item) => (
                <span key={item} className="flex items-center gap-2 rounded-sm bg-white/[0.04] px-2 py-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-200" />
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
