"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, GitBranch, Radar, Scale, ShieldCheck, Sparkles } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils/cn";

export function HeroSection() {
  return (
    <section className="relative mx-auto grid max-w-7xl items-center gap-12 overflow-hidden px-4 py-16 sm:px-6 lg:min-h-[760px] lg:grid-cols-[minmax(0,1fr)_minmax(0,0.88fr)] lg:px-8">
      <div className="pointer-events-none absolute inset-x-4 top-8 h-px bg-gradient-to-r from-cyan-200/0 via-cyan-200/22 to-emerald-200/0" />
      <motion.div
        initial={false}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="min-w-0"
      >
        <div className="mb-5 inline-flex items-center gap-2 rounded-sm border border-cyan-300/25 bg-cyan-300/10 px-3 py-1 text-xs uppercase text-cyan-100 shadow-[0_12px_40px_rgba(34,211,238,0.12)]">
          <ShieldCheck className="h-3.5 w-3.5" />
          Structured reflection before persuasion
        </div>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-normal text-white sm:text-6xl lg:text-7xl">
          Think better before you argue.
        </h1>
        <p className="mt-6 max-w-2xl text-base leading-8 text-slate-300 sm:text-lg">
          MirrorMind turns your opinions into visual argument maps, reveals
          hidden assumptions, shows the strongest opposing view, and helps you
          practice intellectual honesty.
        </p>
        <div className="mt-8 grid max-w-2xl gap-3 sm:grid-cols-3">
          {[
            ["Evidence", "source-backed"],
            ["Arena", "perspective-tested"],
            ["Report", "export-ready"]
          ].map(([label, value]) => (
            <div key={label} className="metric-tile rounded-md px-4 py-3">
              <p className="text-xs uppercase text-muted-foreground">{label}</p>
              <p className="mt-1 text-sm font-medium text-cyan-50">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/new" className={cn(buttonVariants({ size: "lg" }))}>
            Start Reflecting
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/about"
            className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}
          >
            Read the Method
          </Link>
        </div>
      </motion.div>
      <motion.div
        initial={false}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.15, duration: 0.65 }}
        className="relative min-w-0 animate-[softFloat_5s_ease-in-out_infinite_alternate]"
      >
        <div className="premium-surface rounded-md border border-white/10 bg-black/34 p-5 shadow-[0_24px_110px_rgba(0,0,0,0.34)] backdrop-blur-xl">
          <div className="mb-4 flex items-center justify-between border-b border-white/10 pb-4">
            <div>
              <p className="text-xs uppercase text-cyan-100">Argument map</p>
              <h2 className="mt-1 font-semibold">Strict attendance policy</h2>
            </div>
            <div className="flex items-center gap-2">
              <Radar className="h-5 w-5 text-emerald-200" />
              <GitBranch className="h-5 w-5 text-cyan-200" />
            </div>
          </div>
          <div className="grid gap-3">
            <div className="rounded-md border border-cyan-300/25 bg-cyan-300/10 p-4">
              <p className="text-sm font-medium text-cyan-50">Main claim</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Attendance should be strict because students need discipline.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-md border border-violet-300/25 bg-violet-300/10 p-4">
                <p className="text-sm font-medium text-violet-50">Supporting reason</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Clear rules may improve consistency.
                </p>
              </div>
              <div className="rounded-md border border-amber-300/25 bg-amber-300/10 p-4">
                <p className="text-sm font-medium text-amber-50">Hidden assumption</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Strictness affects all students fairly.
                </p>
              </div>
            </div>
            <div className="rounded-md border border-rose-300/25 bg-rose-300/10 p-4">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-rose-100" />
                <p className="text-sm font-medium text-rose-50">
                  Strongest opposing view
                </p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                A strict policy can punish students with health, work, commute,
                or emergency constraints.
              </p>
            </div>
            <div className="rounded-md border border-emerald-300/20 bg-emerald-300/10 p-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-100" />
                <p className="text-sm font-medium text-emerald-50">
                  Citation layer
                </p>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Research lookup attaches real sources and flags weak evidence.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
