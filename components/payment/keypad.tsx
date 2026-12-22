"use client";

import { Delete } from "lucide-react";
import { cn } from "@/lib/utils";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "00", "0", "back"] as const;

/** Phone-style number pad (3 x 4). Calls onKey with a digit string, "00" or "back". */
export function Keypad({ onKey, className }: { onKey: (key: string) => void; className?: string }) {
  return (
    <div className={cn("grid grid-cols-3 gap-y-1.5", className)}>
      {KEYS.map((k) => (
        <button
          key={k}
          type="button"
          onClick={() => onKey(k)}
          aria-label={k === "back" ? "Delete" : k}
          className="mx-auto grid h-[clamp(40px,7svh,56px)] w-20 place-items-center rounded-2xl font-heading text-[24px] font-medium text-auth-tx transition active:scale-90 active:bg-auth-pr/10 hover:bg-auth-pr/5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-auth-pr/25"
        >
          {k === "back" ? <Delete className="h-6 w-6 text-auth-mu" /> : k}
        </button>
      ))}
    </div>
  );
}
