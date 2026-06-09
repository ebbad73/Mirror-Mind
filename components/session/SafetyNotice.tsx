import { AlertTriangle } from "lucide-react";

export function SafetyNotice() {
  return (
    <div className="premium-surface rounded-md border border-amber-300/25 bg-amber-300/10 p-4 text-sm text-amber-50 shadow-[0_18px_70px_rgba(0,0,0,0.2)]">
      <div className="mb-2 flex items-center gap-2 font-medium">
        <AlertTriangle className="h-4 w-4" />
        Reasoning aid
      </div>
      <p className="leading-6 text-amber-100/80">
        This is a reasoning aid, not a final judgment. Possible fallacies are
        suggestions, not definitive labels. For legal, medical, financial, or
        mental health matters, consult a qualified professional. Political and
        sensitive topics should be handled neutrally. Offline analysis uses
        rule-based reasoning patterns and may miss nuance.
      </p>
    </div>
  );
}
