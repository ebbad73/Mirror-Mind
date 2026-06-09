import type { ReactNode } from "react";
import { AmbientParticleField } from "./AmbientParticleField";
import { Navbar } from "./Navbar";
import { StartupExperience } from "./StartupExperience";

export async function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen overflow-x-hidden bg-background text-foreground">
      <StartupExperience />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(180deg,#050814_0%,#060910_34%,#08110f_68%,#09080f_100%)]" />
      <div className="fixed inset-0 -z-10 bg-analysis-grid bg-[length:38px_38px] opacity-45 [mask-image:linear-gradient(to_bottom,black,transparent_88%)]" />
      <div className="fixed inset-0 -z-10 bg-[linear-gradient(118deg,rgba(34,211,238,0.06),transparent_24%,rgba(245,158,11,0.035)_50%,rgba(16,185,129,0.055)_72%,transparent_92%)]" />
      <div className="fixed inset-x-0 top-16 -z-10 h-px bg-gradient-to-r from-transparent via-cyan-200/20 to-transparent" />
      <AmbientParticleField />
      <Navbar />
      <main className="animate-[pageReveal_720ms_ease-out_both]">{children}</main>
    </div>
  );
}
