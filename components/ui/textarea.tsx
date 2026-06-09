import * as React from "react";
import { cn } from "@/lib/utils/cn";

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      "flex min-h-[180px] w-full rounded-md border border-input bg-black/30 px-4 py-4 text-sm leading-7 text-foreground outline-none ring-offset-background shadow-[inset_0_1px_0_rgba(255,255,255,0.035)] transition placeholder:text-muted-foreground hover:border-cyan-200/25 focus-visible:border-cyan-200/50 focus-visible:bg-black/38 focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
      className
    )}
    {...props}
  />
));
Textarea.displayName = "Textarea";
