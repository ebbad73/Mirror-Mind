"use client";

import { motion } from "framer-motion";

const lines = [
  "Separating claim from support",
  "Looking for hidden assumptions",
  "Building the strongest opposing view",
  "Preparing the Empathy Lock"
];

export function LoadingAnalysis() {
  return (
    <div className="premium-surface rounded-md border border-cyan-300/20 bg-cyan-300/10 p-5">
      <div className="mb-4 h-2 overflow-hidden rounded-sm bg-white/10">
        <motion.div
          className="h-full w-1/2 rounded-sm bg-cyan-200"
          animate={{ x: ["-100%", "220%"] }}
          transition={{ duration: 1.4, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
      <div className="grid gap-2 text-sm text-muted-foreground">
        {lines.map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
    </div>
  );
}
