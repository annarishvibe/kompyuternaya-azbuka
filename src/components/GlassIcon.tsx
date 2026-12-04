import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function GlassIcon({ icon: Icon, className }: { icon: LucideIcon; className?: string }) {
  return (
    <span className={cn("glass-icon h-11 w-11 shrink-0", className)} aria-hidden="true">
      <Icon className="relative z-10 h-5 w-5" strokeWidth={2.2} />
    </span>
  );
}
