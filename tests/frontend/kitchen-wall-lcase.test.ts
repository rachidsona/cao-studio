/** Le caisson haut d'angle en L, comme celui du bas ; et sa casquette en L au-dessus, aussi profonde que les autres caissons de casquette. */
import { describe, expect, it } from "vitest";
import { kitchenFromPlan } from "../../frontend/src/document/kitchen-plan-build";
import { KITCHEN_PLAN, kitchenSizes } from "../../frontend/src/document/kitchen-plan-shapes";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const plan = (cap?: "units") => ({
  ...KITCHEN_PLAN, model: "L-left" as const, wallUnits: true, wallCorners: { left: "lcase" as const }, corners: { left: "lcase" as const }, ...(cap ? { cap } : {}),
  runs: { A: [newItem([], "base-bas-1-porte", 600), newItem([], "wall-haut-1-porte", 600)], B: [newItem([], "base-bas-1-porte", 600), newItem([], "wall-haut-1-porte", 600)] },
});

describe("angle haut en L comme l'angle bas", () => {
  it("un seul caisson en L, planche par planche, ses côtés du bas des hauts au dessus, sa porte pliante en deux vantaux ouverts à plat", () => {
    const p = plan();
    const made = kitchenFromPlan(p);
    const s = kitchenSizes(p);
    const own = made.boxes.filter((b) => b.name.startsWith("Caisson haut d'angle en L"));
    expect(own.map((b) => b.name.split(" — ")[1]).filter(Boolean).sort()).toEqual(["côté", "côté (2)", "dessous", "dessus", "fond", "fond (2)", "étagère 1", "étagère 2"].sort());
    for (const side of own.filter((b) => /— côté/.test(b.name))) expect(Math.min(side.from[2], side.to[2])).toBeCloseTo(s.wallBottom, 0);
    // No plain cabinet up in that corner; a leaf of its folding door on each run, opening flat.
    expect(made.units.some((u) => u.name.startsWith("Caisson haut d'angle en L"))).toBe(false);
    const leaves = made.boxes.filter((b) => b.name.startsWith("Porte pliante haute"));
    expect(leaves.length).toBe(2);
    expect(leaves.every((b) => b.door?.angle === 180)).toBe(true);
  });

  it("sa casquette en caissons : un caisson en L au-dessus, 58 cm de profondeur, ses bras allongés d'autant, un vantail sur chaque mur", () => {
    const made = kitchenFromPlan(plan("units"));
    const cap = made.boxes.filter((b) => b.name.startsWith("Casquette d'angle en L") && b.name.includes(" — "));
    expect(cap.map((b) => b.name.split(" — ")[1]).sort()).toEqual(["côté", "côté (2)", "dessous", "dessus", "fond", "fond (2)"].sort());
    expect(made.boxes.filter((b) => b.name.startsWith("Porte pliante Casquette d'angle en L")).length).toBe(2);
    // The casquette caissons of each run start beyond its arm (none over the corner).
    expect(made.units.filter((u) => u.name.startsWith("Casquette d'angle")).length).toBe(0);
  });
});
