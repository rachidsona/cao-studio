/** Le fileur que le plan met dans un reste au bout d'un linéaire, cliqué sur la bande : un fileur posé, à sa place, qui se règle comme un meuble ; entre deux meubles, pas de fileur. */
import { describe, expect, it } from "vitest";
import { fillerFromGap } from "../../frontend/src/app/kitchen/kitchen-run-fillers";
import { kitchenFromPlan } from "../../frontend/src/document/kitchen-plan-build";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import type { KitchenFloorPlan, KitchenRunItem } from "../../frontend/src/document/types";
import { FILLER, newItem } from "../../frontend/src/features/kitchen-run-items";

const units = (list: [string, number][]) => list.reduce<KitchenRunItem[]>((items, [m, w]) => [...items, newItem(items, m, w)], []);
const plan = (B: KitchenRunItem[]): KitchenFloorPlan => ({ ...KITCHEN_PLAN, model: "U", lengthA: 3000, lengthB: 2500, lengthC: 2500, rest: { B: "start" }, runs: { B } });

const runA = (A: KitchenRunItem[]): KitchenFloorPlan => ({ ...KITCHEN_PLAN, model: "I", lengthA: 2450, runs: { A } });
const whereA = (p: KitchenFloorPlan) => (kitchenFromPlan(p).fills.A?.placed ?? []).filter((pl) => pl.row === "base").map((pl) => [pl.item.model, Math.round(pl.at), Math.round(pl.item.width)]);

describe("fileur d'un reste choisi sur la bande", () => {
  it("le reste entre deux meubles (une colonne et un bas) reste ouvert : pas de fileur que l'on n'a pas demandé", () => {
    // Two columns from the start, a base unit pushed to the corner: the 51 mm left between them is room kept open.
    const fill = kitchenFromPlan(plan(units([["tall-colonne-rangement", 600], ["tall-colonne-rangement", 600], ["base-bas-3-tiroirs", 600]]))).fills.B!;
    expect(fill.fillers).toEqual([]);
    expect(fill.free.some(([a, b]) => Math.round(b - a) === 51)).toBe(true);
  });

  it("au bout du linéaire, devient un fileur posé à sa place : rien ne bouge, et il se déplace ou s'ôte comme un meuble", () => {
    // Four units on 2450 mm: the 50 mm left at the end closed by a filler.
    const items = units([["base-bas-3-tiroirs", 600], ["base-bas-1-porte", 600], ["base-bas-1-porte", 600], ["base-bas-1-porte", 600]]);
    const fill = kitchenFromPlan(runA(items)).fills.A!;
    expect(fill.fillers.map(([a, b]) => Math.round(b - a))).toEqual([50]);
    const made = fillerFromGap(items, fill, fill.fillers[0]!);
    expect(made.items.map((i) => i.model)).toEqual(["base-bas-3-tiroirs", "base-bas-1-porte", "base-bas-1-porte", "base-bas-1-porte", FILLER]);
    expect(made.items.find((i) => i.id === made.id)?.width).toBe(50);
    // In its place: the units where they were, no filler left to the plan.
    expect(kitchenFromPlan(runA(made.items)).fills.A!.fillers).toEqual([]);
    expect(whereA(runA(made.items))).toEqual([["base-bas-3-tiroirs", 0, 600], ["base-bas-1-porte", 600, 600], ["base-bas-1-porte", 1200, 600], ["base-bas-1-porte", 1800, 600], [FILLER, 2400, 50]]);
  });

  it("en haut aussi, un reste étroit est de la place libre, comme les autres", () => {
    const fill = kitchenFromPlan(runA(units([["wall-haut-1-porte", 600], ["wall-haut-1-porte", 600], ["wall-haut-1-porte", 600], ["wall-haut-1-porte", 600]]))).fills.A!;
    expect(fill.wallFree.some(([a, b]) => Math.round(a) === 2400 && Math.round(b) === 2450)).toBe(true);
  });
});
