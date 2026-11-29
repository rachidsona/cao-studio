/** « Mes meubles » : repris d'un caisson, il garde ses réglages ; mis à jour, il refait les meubles posés, ce qu'on y a réglé restant. */
import { describe, expect, it } from "vitest";
import { addKitchenUnit, CATALOG, entryFromCabinet, type CatalogEntry } from "../../frontend/src/document/kitchen-catalog";
import { kitchenPlanIn, ownPlacedOld, withKitchenBuilt, withKitchenPlan, withOwnApplied } from "../../frontend/src/document/kitchen-floor";
import { runCabinets } from "../../frontend/src/document/kitchen-plan-add";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { syncKitchenPlans } from "../../frontend/src/document/kitchen-sync";
import { findFeature, updateFeature } from "../../frontend/src/document/operations";
import { parseDocument } from "../../frontend/src/document/validate";
import { createReferencePlate, PART_SEPARATOR, type CabinetFeature, type CadDocument } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const model = CATALOG.find((e) => e.id === "wall-haut-1-porte-600")!;

/** A wall unit with 30 mm sides, an inset back and an oak carcass, kept as one's own. */
function kept(): CatalogEntry {
  const placed = addKitchenUnit(createReferencePlate(), model);
  let doc = updateFeature(placed.doc, placed.cabinet.id, (f) => ({ ...f, sideThickness: 30, back: "inset", backThickness: 8 }) as CabinetFeature);
  doc = { ...doc, bodyInfo: { ...doc.bodyInfo, [`${placed.cabinet.id}${PART_SEPARATOR}0`]: { material: "solid-oak" } } };
  return { ...entryFromCabinet(doc, findFeature(doc, placed.cabinet.id) as CabinetFeature), version: 1 };
}

const kitchen = (entry: CatalogEntry) => {
  const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "L-left", lengthA: 3600, runs: {}, made: {} });
  const item = newItem([], entry.id, entry.width, entry);
  const made = withKitchenBuilt(base.doc, base.id, { runs: { A: [item] } });
  if (typeof made === "string") throw new Error(made);
  return { doc: made.doc, id: base.id, item };
};
const cabinetOf = (doc: CadDocument, id: string, item: string) => findFeature(doc, runCabinets(doc, id, "A").find((c) => c.item === item)!.cabinet) as CabinetFeature;

describe("mes meubles gardent l'état de leur caisson", () => {
  it("repris d'un caisson : ses côtés, son fond, sa matière ; posé seul, il est refait ainsi", () => {
    const e = kept();
    expect(e.keep?.cabinet).toMatchObject({ sideThickness: 30, back: "inset", backThickness: 8, thickness: 18 });
    expect(e.keep?.carcass?.["Côté gauche"]).toBe("solid-oak");
    const { doc, cabinet } = addKitchenUnit(createReferencePlate(), e);
    expect(cabinet).toMatchObject({ sideThickness: 30, back: "inset", backThickness: 8 });
    expect(doc.bodyInfo?.[`${cabinet.id}${PART_SEPARATOR}0`]?.material).toBe("solid-oak");
  });

  it("posé dans un linéaire : fait ainsi, gardé par le document, et la synchro ne recopie pas ses réglages dans le meuble", () => {
    const e = kept();
    const { doc, id, item } = kitchen(e);
    const c = cabinetOf(doc, id, item.id);
    expect(c).toMatchObject({ sideThickness: 30, back: "inset" });
    expect(() => parseDocument(JSON.parse(JSON.stringify(doc)))).not.toThrow();
    // Changed by hand: only that is kept by the unit.
    const synced = syncKitchenPlans(doc, updateFeature(doc, c.id, (f) => ({ ...f, thickness: 19 }) as CabinetFeature));
    expect(kitchenPlanIn(synced, id)!.runs!.A![0]!.keep?.cabinet).toEqual({ thickness: 19 });
  });

  it("mis à jour : « ↻ » refait les meubles posés comme lui, ce qu'on y a réglé restant", () => {
    const e = kept();
    const { doc, id, item } = kitchen(e);
    const c = cabinetOf(doc, id, item.id);
    const synced = syncKitchenPlans(doc, updateFeature(doc, c.id, (f) => ({ ...f, thickness: 19 }) as CabinetFeature));
    const v2: CatalogEntry = { ...e, version: 2, keep: { ...e.keep, cabinet: { ...e.keep!.cabinet, sideThickness: 25 } } };
    expect(ownPlacedOld(synced, e)).toBe(0);
    expect(ownPlacedOld(synced, v2)).toBe(1);
    const applied = withOwnApplied(synced, v2);
    if (typeof applied === "string") throw new Error(applied);
    expect(cabinetOf(applied.doc, id, item.id)).toMatchObject({ sideThickness: 25, thickness: 19 });
    expect(ownPlacedOld(applied.doc, v2)).toBe(0);
  });
});
