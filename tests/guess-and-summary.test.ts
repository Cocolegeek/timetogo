import { test } from "node:test";
import assert from "node:assert/strict";
import { splitSummary } from "../lib/budget/split-summary.ts";
import { guessStepType } from "../lib/guess-step-type.ts";

const names: Record<string, string> = { a: "Adrien", c: "Corentin", t: "Théophane" };
const shares = (xs: [string, number][]) => xs.map(([participantId, share]) => ({ participantId, share, excluded: share === 0 }));
const run = (payer: string, xs: [string, number][], myId: string | null = "a") =>
  splitSummary({ shares: shares(xs), payerIds: [payer], myId, nameOf: (id) => names[id], currency: "EUR" })?.replace(/\s/g, " ") ?? null;

test("je paie pour tous : qui me devra", () => {
  assert.equal(run("a", [["a", 20], ["c", 20], ["t", 20]]), "Corentin et Théophane te devront 20 € chacun.");
});

test("un autre paie : ce que je devrai", () => {
  assert.equal(run("c", [["a", 20], ["c", 20], ["t", 20]]), "Tu devras 20 € à Corentin.");
});

test("juste pour moi, ou pas concerné", () => {
  assert.equal(run("a", [["a", 60]]), "Juste pour toi : personne ne te doit rien.");
  assert.equal(run("c", [["c", 30], ["t", 30]]), "Tu ne devras rien pour cette dépense.");
  assert.equal(run("a", [["a", 0]]), null);
});

test("type d'étape deviné", () => {
  assert.equal(guessStepType("Restaurant"), "food");
  assert.equal(guessStepType("Dîner chez Léa"), "food");
  assert.equal(guessStepType("Hôtel du port"), "accommodation");
  assert.equal(guessStepType("Visite du Colisée"), null);
  assert.equal(guessStepType("Barcelone"), null);
});
