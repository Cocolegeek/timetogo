"use client";

import { useState } from "react";
import { CalendarOff, Check, ListChecks, Map, UtensilsCrossed, type LucideIcon } from "lucide-react";
import { TRIP_MODULES } from "@/lib/trip-features";
import { haptic } from "@/lib/haptics";
import { cn } from "@/lib/utils";
import type { TripModule } from "@/types";

const ICONS: Record<TripModule, LucideIcon> = { planning: Map, menus: UtensilsCrossed, lists: ListChecks };

interface ModulePickerProps {
  value: TripModule[];
  onChange: (next: TripModule[]) => void;
  /** Faux sans dates : planning et menus ont besoin de jours. */
  canPlan: boolean;
}

/** Les espaces en plus du budget : une ligne chacun, avec à quoi il sert. */
export function ModulePicker({ value, onChange, canPlan }: ModulePickerProps) {
  const [hint, setHint] = useState(false);
  return (
    <div>
      <p className="mb-2 px-1 text-sm font-semibold">
        En plus du budget <span className="font-normal text-muted-foreground">(au choix)</span>
      </p>
      <div className="overflow-hidden rounded-[1.25rem] bg-secondary">
        {TRIP_MODULES.map((m, i) => {
          const Icon = ICONS[m.id];
          const locked = m.needsDates && !canPlan;
          const on = !locked && value.includes(m.id);
          return (
            <button
              key={m.id}
              type="button"
              role="switch"
              aria-checked={on}
              aria-disabled={locked}
              aria-label={locked ? `${m.label} (il faut des dates)` : m.label}
              onClick={() => {
                if (locked) {
                  haptic("light");
                  setHint(true);
                  return;
                }
                setHint(false);
                haptic("light");
                onChange(on ? value.filter((x) => x !== m.id) : [...value, m.id]);
              }}
              className={cn("flex min-h-16 w-full items-center gap-3.5 px-4 py-2.5 text-left", i > 0 && "border-t border-border", locked && "opacity-45")}
            >
              <Icon size={22} className="shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[0.9375rem] font-semibold">{m.label}</span>
                <span className="block text-sm text-muted-foreground">{locked ? "Il faut des dates" : m.hint}</span>
              </span>
              <span
                aria-hidden="true"
                className={cn(
                  "flex size-7 shrink-0 items-center justify-center rounded-full",
                  on ? "bg-primary text-primary-foreground" : "ring-2 ring-foreground/20 ring-inset"
                )}
              >
                {locked ? <CalendarOff size={14} /> : on ? <Check size={16} strokeWidth={3} /> : null}
              </span>
            </button>
          );
        })}
      </div>
      {hint && !canPlan && (
        <p role="alert" className="mt-2 px-1 text-sm text-muted-foreground">
          Choisis une date pour activer Planning et Menus.
        </p>
      )}
    </div>
  );
}
