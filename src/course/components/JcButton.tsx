// The course button: 44px tap target, cyan / coral / ghost. Kept in its own
// file so pages that don't render markdown don't pull in the markdown libraries.

import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export function JcButton({
  variant = "primary",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "ghost" | "coral" }) {
  return (
    <button
      type="button"
      {...props}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50",
        variant === "primary" && "bg-jc-cyan text-jc-bg hover:bg-[#5fe0f3]",
        variant === "coral" && "bg-jc-coral text-jc-bg hover:bg-[#ff9488]",
        variant === "ghost" && "border border-jc-line bg-transparent text-jc-fg hover:bg-jc-raised",
        className,
      )}
    />
  );
}
