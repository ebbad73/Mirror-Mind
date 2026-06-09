import Link from "next/link";
import {
  BrainCircuit,
  GitBranch,
  LockKeyhole,
  Search,
  ShieldCheck,
  Sparkles
} from "lucide-react";
import { FeatureCard } from "@/components/landing/FeatureCard";
import { HeroSection } from "@/components/landing/HeroSection";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils/cn";

export default function LandingPage() {
  return (
    <>
      <HeroSection />
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          <FeatureCard
            icon={GitBranch}
            title="Map the argument"
            description="Separate the main claim, support, assumptions, evidence gaps, and counterargument into a visual structure."
          />
          <FeatureCard
            icon={Search}
            title="Find weak reasoning"
            description="Spot possible overgeneralization, missing evidence, one-sided framing, and unclear claims."
          />
          <FeatureCard
            icon={LockKeyhole}
            title="Pass Empathy Lock"
            description="Represent the opposing side fairly before unlocking the final reasoning report."
          />
        </div>
      </section>

      <section className="border-y border-white/10 bg-white/[0.035]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-20 sm:px-6 lg:grid-cols-[0.8fr_1fr] lg:px-8">
          <div>
            <p className="text-sm uppercase text-cyan-100">How it works</p>
            <h2 className="mt-3 text-3xl font-semibold">A reasoning workflow, not a chatbot.</h2>
            <p className="mt-4 text-sm leading-7 text-muted-foreground">
              MirrorMind turns a messy opinion into a structured analysis, shows
              the strongest opposing view, and asks you to demonstrate fair
              understanding before you continue.
            </p>
          </div>
          <div className="grid gap-3">
            {[
              "Enter a claim, conflict, academic position, or political idea.",
              "Choose the lens: critic, professor, mediator, judge, or opponent.",
              "Review the argument map, scores, evidence gaps, and bias indicators.",
              "Complete Empathy Lock to unlock the final report."
            ].map((step, index) => (
              <div
                key={step}
                className="premium-surface flex gap-4 rounded-md border border-white/10 bg-black/28 p-4"
              >
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-cyan-300/10 text-sm text-cyan-100">
                  {index + 1}
                </span>
                <p className="text-sm leading-6 text-muted-foreground">{step}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-2 text-cyan-100">
                <BrainCircuit className="h-5 w-5" />
                <p className="text-sm uppercase">Example analysis preview</p>
              </div>
              <h2 className="mt-4 text-2xl font-semibold">
                University attendance policy should be strict.
              </h2>
              <div className="mt-6 grid gap-3">
                <div className="rounded-md border border-violet-300/20 bg-violet-300/10 p-4">
                  <p className="font-medium">Supporting reason</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Students may benefit from predictable expectations.
                  </p>
                </div>
                <div className="rounded-md border border-amber-300/20 bg-amber-300/10 p-4">
                  <p className="font-medium">Hidden assumption</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Strict attendance produces discipline without unfairly
                    punishing legitimate constraints.
                  </p>
                </div>
                <div className="rounded-md border border-rose-300/20 bg-rose-300/10 p-4">
                  <p className="font-medium">Strongest counterargument</p>
                  <p className="mt-1 text-sm text-muted-foreground">
                    A rigid policy may harm students with health, commuting,
                    employment, caregiving, or emergency constraints.
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
          <div className="premium-surface rounded-md border border-emerald-300/20 bg-emerald-300/10 p-6 shadow-[0_24px_90px_rgba(0,0,0,0.22)]">
            <ShieldCheck className="h-6 w-6 text-emerald-200" />
            <h2 className="mt-4 text-2xl font-semibold">Built for careful topics.</h2>
            <p className="mt-3 text-sm leading-7 text-muted-foreground">
              MirrorMind does not present AI analysis as truth. It treats fallacy
              detection as suggestive, handles political topics neutrally, and
              keeps relationship analysis focused on communication and
              perspective-taking.
            </p>
            <Link href="/new" className={cn(buttonVariants(), "mt-6")}>
              Start Reflecting
              <Sparkles className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-white/10 px-4 py-8 text-center text-sm text-muted-foreground">
        MirrorMind is a reasoning aid, not professional advice.
      </footer>
    </>
  );
}
