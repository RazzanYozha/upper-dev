"use client";

import { useState } from "react";
import { Camera } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Hairstyle } from "@/lib/types";
import { AiStudio } from "./ai-studio";
import { LiveStudio } from "./live-studio";

/** Live, on-device analysis by default; the illustrated demo remains available as a fallback. */
export function AiStudioExperience({ hairstyles }: { hairstyles: Hairstyle[] }) {
  const [mode, setMode] = useState<"live" | "demo">("live");

  if (mode === "demo") {
    return (
      <div className="space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-md)] border border-beige bg-surface px-5 py-4 text-sm">
          <span className="text-charcoal-soft">You’re viewing the demo with example results.</span>
          <Button size="sm" onClick={() => setMode("live")}>
            <Camera className="size-3.5" /> Try live analysis
          </Button>
        </div>
        <AiStudio hairstyles={hairstyles} />
      </div>
    );
  }
  return <LiveStudio hairstyles={hairstyles} onUseDemo={() => setMode("demo")} />;
}
