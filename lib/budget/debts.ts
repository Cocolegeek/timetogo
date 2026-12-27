import type { Balance, Settlement, Expense, Participant } from "@/types";

export function computeBalances(
  expenses: Expense[],
  participants: Participant[]
): Balance[] {
  const paid: Record<string, number> = {};
  const owes: Record<string, number> = {};

  const net: Record<string, number> = {};

  for (const p of participants) {
    paid[p.id] = 0;
    owes[p.id] = 0;
    net[p.id] = 0;
  }

  // Un remboursement déplace le solde, mais ce n'est ni une avance ni une part de dépense.
  for (const expense of expenses) {
    const spending = expense.category !== "reimbursement";
    for (const payer of expense.payers) {
      net[payer.participantId] = (net[payer.participantId] ?? 0) + payer.amount;
      if (spending) paid[payer.participantId] = (paid[payer.participantId] ?? 0) + payer.amount;
    }

    for (const split of expense.splits) {
      const share = split.share ?? 0;
      net[split.participantId] = (net[split.participantId] ?? 0) - share;
      if (spending) owes[split.participantId] = (owes[split.participantId] ?? 0) + share;
    }
  }

  return participants.map((p) => ({
    participantId: p.id,
    paid: paid[p.id] ?? 0,
    owes: owes[p.id] ?? 0,
    net: net[p.id] ?? 0,
  }));
}

/**
 * Greedy algorithm: réduit le nombre de virements au minimum.
 * Complexité O(n log n). Exemple : A doit 10 à B, B doit 10 à C → A doit 10 à C.
 */
export function simplifyDebts(balances: Balance[]): Settlement[] {
  const EPSILON = 0.005;

  const nets = balances.map((b) => ({ id: b.participantId, net: b.net }));

  const creditors = nets
    .filter((n) => n.net > EPSILON)
    .sort((a, b) => b.net - a.net);
  const debtors = nets
    .filter((n) => n.net < -EPSILON)
    .sort((a, b) => a.net - b.net);

  const settlements: Settlement[] = [];
  let i = 0;
  let j = 0;

  while (i < creditors.length && j < debtors.length) {
    const credit = creditors[i].net;
    const debt = Math.abs(debtors[j].net);
    const amount = Math.round(Math.min(credit, debt) * 100) / 100;

    settlements.push({
      fromId: debtors[j].id,
      toId: creditors[i].id,
      amount,
    });

    creditors[i].net -= amount;
    debtors[j].net += amount;

    if (Math.abs(creditors[i].net) < EPSILON) i++;
    if (Math.abs(debtors[j].net) < EPSILON) j++;
  }

  return settlements;
}
