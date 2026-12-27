import { formatCurrency } from "../format-currency.ts";

export interface SplitSummaryInput {
  /** Part de chacun dans la devise du groupe (les exclus à 0). */
  shares: { participantId: string; share?: number; excluded: boolean }[];
  payerIds: string[];
  myId: string | null;
  nameOf: (id: string) => string;
  currency: string;
}

const list = (names: string[]) =>
  names.length <= 2 ? names.join(" et ") : `${names.slice(0, 2).join(", ")} et ${names.length - 2} autre${names.length > 3 ? "s" : ""}`;

/**
 * Ce que la dépense change, en une phrase : « payé par toi, partagé entre tous » ne disait pas qui devra quoi.
 * null tant qu'il n'y a rien à dire (montant vide, plusieurs payeurs).
 */
export function splitSummary({ shares, payerIds, myId, nameOf, currency }: SplitSummaryInput): string | null {
  const active = shares.filter((s) => !s.excluded).map((s) => ({ ...s, share: s.share ?? 0 })).filter((s) => s.share > 0);
  if (active.length === 0 || payerIds.length !== 1) return null;
  const payer = payerIds[0];
  const owing = active.filter((s) => s.participantId !== payer);
  const same = owing.every((s) => Math.abs(s.share - owing[0].share) < 0.011);

  if (payer === myId) {
    if (owing.length === 0) return "Juste pour toi : personne ne te doit rien.";
    const names = list(owing.map((s) => nameOf(s.participantId)));
    const verb = owing.length > 1 ? "te devront" : "te devra";
    if (same) return `${names} ${verb} ${formatCurrency(owing[0].share, currency)}${owing.length > 1 ? " chacun" : ""}.`;
    return `On te devra ${formatCurrency(owing.reduce((n, s) => n + s.share, 0), currency)}.`;
  }

  const mine = owing.find((s) => s.participantId === myId);
  if (mine) return `Tu devras ${formatCurrency(mine.share, currency)} à ${nameOf(payer)}.`;
  if (myId) return "Tu ne devras rien pour cette dépense.";
  return null;
}
