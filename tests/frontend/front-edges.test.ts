/** Le jeu de chaque bord des façades — dessus, dessous, côté gauche, côté droit — comme pour les tiroirs. */
import { describe, expect, it } from "vitest";
import type { PartitionParams } from "../../frontend/src/document/sketch";
import type { CabinetFeature, FrontsFeature } from "../../frontend/src/document/types";
import { frontArea } from "../../frontend/src/features/fronts-parts";
import { partitionDoors } from "../../frontend/src/features/niche-parts";
import { KITCHEN_PLAN, kitchenPlanProblem } from "../../frontend/src/document/kitchen-plan-shapes";

const cabinet: CabinetFeature = { id: "c1", type: "cabinet", name: "Bas", origin: [0, 0, 0], width: 600, height: 870, depth: 560, thickness: 18, back: "applied", backThickness: 8, shelves: 1, plinth: 150, construction: "sides-through" };
const fronts = (edges?: FrontsFeature["edges"]) => ({ layout: "door" as const, drawers: 1, gap: 3, mount: "overlay" as const, ...(edges ? { edges } : {}) });

describe("jeu de chaque bord des façades", () => {
  it("sans réglage, la moitié du jeu à chaque bord ; réglé, chaque bord le sien", () => {
    expect(frontArea(fronts(), cabinet)).toMatchObject({ x0: 1.5, x1: 598.5, z0: 151.5, z1: 868.5 });
    expect(frontArea(fronts({ top: 4, bottom: 0, left: 2, right: 5 }), cabinet)).toMatchObject({ x0: 2, x1: 595, z0: 150, z1: 866 });
  });

  it("les portes d'une Répartition : les bords du dehors à leur jeu, entre deux portes la moitié du jeu", () => {
    const input: PartitionParams = { length: 1200, height: 870, thickness: 18, cases: 2, dividers: ["single"], boards: true, plinth: 150, outer: "side", single: "board", double: "side" };
    const doors = partitionDoors(input, [0, 0], 3, [], [], { top: 4, bottom: 0, left: 2, right: 5 });
    if (typeof doors === "string") throw new Error(doors);
    expect(doors[0]![0]).toBe(2);
    expect(doors[1]![2]).toBe(1195);
    expect(doors.every((d) => d[1] === 150 && d[3] === 866)).toBe(true);
    expect(doors[1]![0] - doors[0]![2]).toBeCloseTo(3, 6);
  });

  it("un jeu de bord du plan hors de 0 à 10 mm est refusé", () => {
    expect(kitchenPlanProblem({ ...KITCHEN_PLAN, frontLook: { edges: { top: 12 } } })).toMatch(/0 à 10 mm/);
    expect(kitchenPlanProblem({ ...KITCHEN_PLAN, frontLook: { edges: { top: 4 } } })).toBeNull();
  });
});

describe("le jeu du Plan de cuisine sur les caissons déjà posés", () => {
  it("refaite, la cuisine donne son jeu dessus aux portes des caissons en Répartition de ses linéaires ; sans jeu au plan, rien ne change", async () => {
    const { withFrontLookOnCaissons } = await import("../../frontend/src/document/caisson-front-look");
    const { withKitchenPlan } = await import("../../frontend/src/document/kitchen-floor");
    const { extrusionGroups, partitionRecord, rebuildChain } = await import("../../frontend/src/sketcher/partition-history");
    const { withSketchExtrusion } = await import("../../frontend/src/document/sketch-extrusion");
    const { syncPartitionDoors } = await import("../../frontend/src/document/partition-doors");
    const { createReferencePlate } = await import("../../frontend/src/document/types");
    const input: PartitionParams = { length: 600, height: 870, thickness: 18, cases: 2, dividers: ["none"], boards: true, plinth: 150, outer: "side", single: "board", double: "side" };
    const record = partitionRecord("of1", "Caisson", input, [0, 0], 560);
    const step = record.step!.kind === "partition" ? { ...record.step!, doors: { gap: 3, thickness: 19, handles: true, joined: [0] } } : record.step!;
    const offsets = [{ ...record, step }];
    const rebuilt = rebuildChain({ ...(await import("../../frontend/src/document/sketch")).emptySketchGeometry(), offsets }, "of1");
    if (typeof rebuilt === "string") throw new Error(rebuilt);
    const sketch = { id: "sk1", type: "sketch" as const, name: "Caisson — Bas", plane: "XZ" as const, offset: 0, ...rebuilt.geometry, offsets };
    const caisson = syncPartitionDoors(withSketchExtrusion({ ...createReferencePlate(), features: [sketch] }, "sk1", sketch, { groups: extrusionGroups([], rebuilt) }), "sk1");
    const plan = (look?: object) => withKitchenPlan(caisson, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, runs: { A: [{ id: "k1", model: "space", width: 600, furnished: "sk1" }] }, made: {}, ...(look ? { frontLook: look } : {}) });
    const doorsOf = (d: typeof caisson) => d.features.find((f) => f.type === "niche" && (f as { fill?: string }).fill === "doors") as { edges?: object; gap: number };
    const on = plan({ edges: { top: 9 } });
    expect(doorsOf(withFrontLookOnCaissons(on.doc, on.id)).edges).toEqual({ top: 9 });
    const off = plan();
    expect(doorsOf(withFrontLookOnCaissons(off.doc, off.id)).edges).toBeUndefined();
  });
});
