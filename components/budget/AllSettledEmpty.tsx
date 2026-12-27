"use client";

import { Check } from "lucide-react";
import { Burst } from "@/components/motion/Burst";

export function AllSettledEmpty({ empty = false }: { empty?: boolean }) {
  if (empty) {
    return (
      <p className="px-6 py-12 text-center text-[0.95rem] text-muted-foreground">
        Aucune dépense pour l&apos;instant : ajoute la première avec le bouton +.
      </p>
    );
  }
  return (
    <div className="animate-fade-up flex flex-col items-center gap-4 px-6 py-12 text-center">
      <span className="animate-pop relative flex size-16 items-center justify-center rounded-[1.25rem] bg-emerald-500 text-white shadow-raised">
        <Check size={30} strokeWidth={2.6} />
        <Burst />
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-xl font-bold tracking-tight">Tout le monde est quitte</p>
        <p className="mx-auto max-w-xs text-[0.95rem] leading-relaxed text-muted-foreground">
          Personne ne doit rien à personne.
        </p>
      </div>
    </div>
  );
}
