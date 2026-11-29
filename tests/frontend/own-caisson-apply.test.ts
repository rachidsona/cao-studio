/** « ↻ » sur un de « Mes caissons » : les caissons posés d'une version plus ancienne refaits comme lui, à leur place. */
import { describe, expect, it } from "vitest";
import { ownCaissonsOld, withCabinetFurnished, withCaissonsPlaced, withOwnCaissonsApplied } from "../../frontend/src/document/cabinet-furnish";
import { caissonEntry } from "../../frontend/src/document/caisson-spec";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CabinetFeature, type CadDocument, type KitchenRunItem, type SketchFeature } from "../../frontend/src/document/types";
import { parseDocument } from "../../frontend/src/document/validate";
import { newItem } from "../../frontend/src/features/kitchen-run-items";
import { isPartition, isShelves } from "../../frontend/src/sketcher/partition-history";

const items = (...list: [string, number][]): KitchenRunItem[] => list.reduce<KitchenRunItem[]>((all, [model, width]) => [...all, newItem(all, model, width)], []);
const caissons = (doc: CadDocument) => doc.features.filter((f): f is SketchFeature => f.type === "sketch" && (f.offsets ?? []).some(isPartition));

describe("« ↻ » sur un de Mes caissons", () => {
  it.each([false, true])("garde la trace du caisson posé, et le refait à sa place quand il a été mis à jour (cuisine en caissons : %s)", (asCaissons) => {
    const made0 = withKitchenPlan({ ...createReferencePlate(), features: [] }, { ...KITCHEN_PLAN, model: "I", lengthA: 2400, asCaissons });
    const built0 = withKitchenBuilt(made0.doc, made0.id, { runs: { A: items(["base-bas-2-portes", 800], ["base-bas-3-tiroirs", 600]) } });
    if (typeof built0 === "string") throw new Error(built0);
    const plan = made0.id;
    const cabinet = built0.doc.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith("Bas 2 portes"))!;
    const furnished = withCabinetFurnished(built0.doc, cabinet.id);
    if (typeof furnished === "string") throw new Error(furnished);
    const kept = caissonEntry(furnished.doc, furnished.sketch, "Mon bas");
    if (typeof kept === "string") throw new Error(kept);
    const v1 = { ...kept, version: 1 };

    // Put on the run at 1000 wide: its room remembers which of « Mes caissons » it is, and in which version.
    const p = kitchenPlanIn(furnished.doc, plan)!;
    const built = withKitchenBuilt(furnished.doc, plan, { runs: { A: [...p.runs!.A!, newItem(p.runs!.A!, v1.id, 1000, { ...v1, width: 1000 })] } });
    if (typeof built === "string") throw new Error(built);
    const placed = withCaissonsPlaced(built.doc, plan).doc;
    const room = kitchenPlanIn(placed, plan)!.runs!.A!.at(-1)!;
    expect(room).toMatchObject({ model: "space", width: 1000, ownFrom: { id: v1.id, version: 1 } });
    expect(() => parseDocument(placed)).not.toThrow();
    expect(ownCaissonsOld(placed, v1)).toBe(0);

    // Updated without its shelf: the caisson put is the old version, made again as it is now.
    const v2 = { ...v1, version: 2, caisson: { ...v1.caisson!, cases: v1.caisson!.cases.map((c) => ({ ...c, steps: [] })) } };
    expect(ownCaissonsOld(placed, v2)).toBe(1);
    const old = caissons(placed).find((c) => c.name === "Caisson — Mon bas")!;
    expect(old.offsets!.filter(isShelves)).toHaveLength(1);
    const applied = withOwnCaissonsApplied(placed, v2);
    if (typeof applied === "string") throw new Error(applied);
    expect(applied.problems).toEqual([]);
    const now = caissons(applied.doc).filter((c) => c.name === "Caisson — Mon bas");
    expect(now).toHaveLength(1);
    expect(now[0]!.offsets!.filter(isShelves)).toHaveLength(0);
    // Its room the same, at the same width, now of version 2; the other caisson and unit left as they were.
    const others = caissons(placed).filter((c) => c.name !== "Caisson — Mon bas").map((c) => c.id);
    expect(kitchenPlanIn(applied.doc, plan)!.runs!.A!.map((i) => [i.model, i.width, i.ownFrom?.version])).toEqual([["space", 800, undefined], [asCaissons ? "space" : "base-bas-3-tiroirs", 600, undefined], ["space", 1000, 2]]);
    expect(caissons(applied.doc).filter((c) => c.name !== "Caisson — Mon bas").map((c) => c.id)).toEqual(others);
    expect(ownCaissonsOld(applied.doc, v2)).toBe(0);
    expect(() => parseDocument(applied.doc)).not.toThrow();
  });
});
