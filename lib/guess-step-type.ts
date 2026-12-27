import type { ItineraryType } from "../types";

const RULES: [ItineraryType, RegExp][] = [
  ["accommodation", /\b(hotel|airbnb|logement|camping|gite|auberge|hostel|nuitee|villa|check[- ]?(in|out))\b/],
  ["food", /\b(resto|restaurant|pizz(a|eria)|burger|sushi|cafe|bar|brasserie|brunch|dejeuner|diner|petit[- ]?dej(euner)?|apero|gouter|glace)\b/],
];

/** Devine le type d'une étape d'après son titre ; null si rien d'évident (on reste sur « Activité »). */
export function guessStepType(title: string): ItineraryType | null {
  const t = title.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  for (const [type, re] of RULES) if (re.test(t)) return type;
  return null;
}
