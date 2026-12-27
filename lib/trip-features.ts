import type { Trip, TripModule } from "@/types";

/**
 * Source de vérité des espaces d'un voyage. Le budget est toujours là ; Planning, Menus et Listes
 * se choisissent à la création et dans les réglages du voyage (colonne `modules`).
 */
export interface TripFeatures {
  hasPlanning: boolean;
  hasMenus: boolean;
  /** Listes « À apporter » / « À faire » (migration 022). */
  hasLists: boolean;
  /** Dépenses répétées (loyer, abonnements) : pour les budgets sans planning. */
  hasRecurring: boolean;
}

export const TRIP_MODULES: { id: TripModule; label: string; hint: string; needsDates: boolean }[] = [
  { id: "planning", label: "Planning", hint: "Qui fait quoi, jour par jour", needsDates: true },
  { id: "menus", label: "Menus", hint: "Les repas et ce qu'il faut acheter", needsDates: true },
  { id: "lists", label: "Listes", hint: "Qui apporte quoi, les choses à faire", needsDates: false },
];

export const ALL_MODULES: TripModule[] = TRIP_MODULES.map((m) => m.id);

export function featuresForModules(modules: readonly TripModule[]): TripFeatures {
  const has = (m: TripModule) => modules.includes(m);
  return {
    hasPlanning: has("planning"),
    hasMenus: has("menus"),
    hasLists: has("lists"),
    hasRecurring: !has("planning"),
  };
}

/** Les espaces d'un voyage. Tolère un voyage gardé en cache avant l'arrivée des espaces (champ absent). */
export function modulesOf(trip: { modules?: readonly TripModule[] | null }): readonly TripModule[] {
  return Array.isArray(trip.modules) ? trip.modules : modulesFromLegacyType(undefined);
}

export function tripFeatures(trip: { modules?: readonly TripModule[] | null }): TripFeatures {
  return featuresForModules(modulesOf(trip));
}

/** Un espace compte dès qu'il est activé ou qu'il contient déjà quelque chose : ajouter dans un espace non coché le fait apparaître. */
export function featuresWithContent(
  trip: { modules?: readonly TripModule[] | null },
  counts: { planning: number; menus: number; lists: number }
): TripFeatures {
  const base = tripFeatures(trip);
  return {
    ...base,
    hasPlanning: base.hasPlanning || counts.planning > 0,
    hasMenus: base.hasMenus || counts.menus > 0,
    hasLists: base.hasLists || counts.lists > 0,
  };
}

/** Planning et menus ont besoin de jours : il faut un début et une fin. */
export function hasPeriod(trip: Pick<Trip, "startDate" | "endDate">): boolean {
  return !!trip.startDate && !!trip.endDate;
}

/** Sans planning ni menus, le Résumé n'a rien de plus à montrer que le budget : on ouvre le budget directement. */
export function tripHref(trip: { id: string; modules?: readonly TripModule[] | null }): string {
  const modules = modulesOf(trip);
  const rich = modules.includes("planning") || modules.includes("menus");
  return rich ? `/trips/${trip.id}` : `/trips/${trip.id}/budget`;
}

/** Ancienne base (colonne `modules` absente) : on retrouve les espaces d'après l'ancien type. */
export function modulesFromLegacyType(type: string | null | undefined): TripModule[] {
  return type === "group" ? ["lists"] : ["planning", "menus", "lists"];
}

export function parseModules(value: unknown, legacyType?: string | null): TripModule[] {
  if (!Array.isArray(value)) return modulesFromLegacyType(legacyType);
  return ALL_MODULES.filter((m) => value.includes(m));
}
