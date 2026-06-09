import { SafetyNotice } from "@/components/session/SafetyNotice";

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <p className="text-sm uppercase text-cyan-100">Method</p>
      <h1 className="mt-2 text-4xl font-semibold">How MirrorMind works</h1>
      <div className="mt-8 space-y-6 text-sm leading-7 text-muted-foreground">
        <p>
          MirrorMind is designed to improve thinking before debate. It breaks a
          claim into structure: main claim, reasons, assumptions, missing
          evidence, possible fallacies, counterarguments, tone, bias indicators,
          and reflection questions.
        </p>
        <p>
          The product is not trying to win an argument for the user. It asks the
          user to slow down, notice where certainty may be too high, and
          represent the opposing view with enough fairness to pass Empathy Lock.
        </p>
        <p>
          AI reasoning analysis can be incomplete or mistaken. Possible fallacies
          are suggestions, not definitive labels. Political and sensitive topics
          should be handled neutrally, and relationship mode should support
          communication rather than diagnosis or manipulation.
        </p>
      </div>
      <div className="mt-8">
        <SafetyNotice />
      </div>
    </div>
  );
}
