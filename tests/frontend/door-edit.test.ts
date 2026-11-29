/** Le menu d'une porte : son sens, sa poignée, la retirer, la changer — pour un caisson, une Répartition, une porte d'angle. */
import { describe, expect, it } from "vitest";
import { doorOf, withDoorFlipped, withDoorHandles, withDoorHinge, withDoorRemoved, withDoorStyle } from "../../frontend/src/document/door-edit";
import { syncPartitionDoors } from "../../frontend/src/document/partition-doors";
import { emptySketchGeometry, type DoorSettings, type PartitionParams } from "../../frontend/src/document/sketch";
import { createReferencePlate, type CabinetFeature, type CadDocument, type FrontsFeature, type NicheFeature, type SketchFeature } from "../../frontend/src/document/types";
import { frontsParts } from "../../frontend/src/features/fronts-parts";
import { nicheGeometry, nicheParts } from "../../frontend/src/features/niche-parts";
import { parseDocument } from "../../frontend/src/document/validate";
import { partitionRecord, rebuildChain } from "../../frontend/src/sketcher/partition-history";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { proposeKitchen } from "../../frontend/src/document/kitchen-propose";

const cabinet: CabinetFeature = { id: "c1", type: "cabinet", name: "Bas", origin: [0, 0, 0], width: 600, height: 870, depth: 560, thickness: 18, back: "applied", backThickness: 8, shelves: 1, plinth: 150, construction: "sides-through" };
const fronts = (layout: FrontsFeature["layout"]): FrontsFeature => ({ id: "fr1", type: "fronts", name: "Façades", cabinet: "c1", layout, drawers: 3, mount: "overlay", gap: 3, thickness: 19, hinges: true, handles: true });
const model = (f: FrontsFeature): CadDocument => ({ ...createReferencePlate(), features: [cabinet, f] });
const doc = (r: CadDocument | string) => {
  if (typeof r === "string") throw new Error(r);
  return r;
};

const INPUT: PartitionParams = { length: 1000, height: 2000, thickness: 18, cases: 4, dividers: ["single", "single", "single"], boards: true, plinth: 0, outer: "board", single: "board", double: "board" };
function partition(doors: DoorSettings): CadDocument {
  const record = partitionRecord("of1", "Répartition 4 cases", INPUT, [0, 0], 400);
  const step = record.step!.kind === "partition" ? { ...record.step!, doors } : record.step!;
  const rebuilt = rebuildChain({ ...emptySketchGeometry(), offsets: [{ ...record, step }] }, "of1");
  if (typeof rebuilt === "string") throw new Error(rebuilt);
  const s: SketchFeature = { id: "sk1", type: "sketch", name: "Esquisse 1", plane: "XZ", offset: 0, ...rebuilt.geometry };
  return syncPartitionDoors({ ...createReferencePlate(), features: [s] }, "sk1");
}
const doorsOf = (d: CadDocument) => d.features.find((f): f is NicheFeature => f.type === "niche" && f.fill === "doors")!;
const handles = (d: CadDocument) => {
  const f = doorsOf(d);
  const n = nicheGeometry(f, d.features[0] as SketchFeature);
  if (typeof n === "string") throw new Error(n);
  return nicheParts(f, n).filter((p) => p.name.startsWith("Porte")).map((p) => p.handle);
};

describe("le menu d'une porte", () => {
  it("la porte d'un caisson s'ouvre de l'autre côté, perd ses poignées, devient tiroirs, se supprime", () => {
    const d = model(fronts("door"));
    expect(doorOf(d, "fr1#0")).toMatchObject({ kind: "fronts", hinge: "left", handles: true });
    const flipped = doc(withDoorFlipped(d, "fr1#0"));
    expect(frontsParts(flipped.features[1] as FrontsFeature, cabinet)[0]!.role).toEqual({ kind: "door", hinge: "right" });
    expect(doorOf(doc(withDoorFlipped(flipped, "fr1#0")), "fr1#0")!.hinge).toBe("left");
    expect(() => parseDocument(JSON.parse(JSON.stringify(flipped)))).not.toThrow();
    expect((doc(withDoorHandles(d, "fr1#0")).features[1] as FrontsFeature).handles).toBe(false);
    expect((doc(withDoorStyle(d, "fr1#0")).features[1] as FrontsFeature).layout).toBe("drawers");
    expect(doc(withDoorRemoved(d, "fr1#0")).features.some((f) => f.type === "fronts")).toBe(false);
    // Two doors: they open from the middle already; one of them taken out alone.
    const two = model(fronts("doors"));
    expect(typeof withDoorFlipped(two, "fr1#1")).toBe("string");
    expect(doc(withDoorRemoved(two, "fr1#1")).removedBodies).toEqual(["fr1#1"]);
    // Drawers are no door.
    expect(doorOf(model(fronts("drawers")), "fr1#0")).toBeNull();
  });

  it("une porte de Répartition, prise par elle ou sa poignée : son sens seul change, sa case reste ouverte si on la supprime", () => {
    const d = partition({ gap: 4, thickness: 19, handles: true });
    const id = doorsOf(d).id;
    expect(handles(d)).toEqual(["right", "left", "right", "left"]);
    // Door 2, by its handle (parts: 4 doors, then 4 handles).
    expect(doorOf(d, `${id}#5`)).toMatchObject({ kind: "partition", index: 1, hinge: "right" });
    const flipped = doc(withDoorFlipped(d, `${id}#5`));
    expect(handles(flipped)).toEqual(["right", "right", "right", "left"]);
    const removed = doc(withDoorRemoved(d, `${id}#1`));
    expect(handles(removed)).toHaveLength(3);
    expect(doorsOf(doc(withDoorHandles(d, `${id}#0`))).handles).toBe(false);
    expect(doorsOf(doc(withDoorStyle(d, `${id}#0`))).style).toBe("frame");
  });

  it("la porte d'un meuble d'angle s'ouvre de l'autre côté, change de style, se retire ; le Plan de cuisine garde son sens et son style", async () => {
    const { syncKitchenPlans } = await import("../../frontend/src/document/kitchen-sync");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "U", lengthA: 3600, corners: { left: "unit" }, runs: {}, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, proposeKitchen(kitchenPlanIn(base.doc, base.id)!));
    if (typeof built === "string") throw new Error(built);
    const made = built.doc;
    const cab = made.features.find((f) => f.type === "cabinet" && f.name === "Meuble d'angle A")!;
    const corner = (d: CadDocument) => d.features.find((f): f is FrontsFeature => f.type === "fronts" && f.name === "Façades Meuble d'angle A")!;
    expect(corner(made).cabinet).toBe(cab.id);
    const id = `${corner(made).id}#0`;
    expect(doorOf(made, id)).toMatchObject({ hinge: "right" });
    // Turned and framed in the 3D, made again (an OK in a run): the plan has kept both.
    const changed = doc(withDoorStyle(doc(withDoorFlipped(made, id)), id, "frame"));
    const synced = syncKitchenPlans(made, changed);
    expect(kitchenPlanIn(synced, base.id)!.cornerSizes!.left!.look).toMatchObject({ side: "left", style: "frame" });
    const again = withKitchenBuilt(synced, base.id, {});
    if (typeof again === "string") throw new Error(again);
    expect(corner(again.doc)).toMatchObject({ side: "left", style: "frame" });
    // Taken out as any single door: its fronts go, the panel stays.
    expect(doc(withDoorRemoved(made, id)).features.some((f) => f.name === "Façades Meuble d'angle A")).toBe(false);
    expect(doorOf(made, made.features.find((f) => f.name.startsWith("Panneau d'angle"))!.id)).toBeNull();
  });
});

describe("le sens d'une porte de cuisine", () => {
  it("tourné dans la 3D, le Plan de cuisine le garde : la cuisine refaite le remet", async () => {
    const { syncKitchenPlans } = await import("../../frontend/src/document/kitchen-sync");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, runs: { A: [{ id: "i1", model: "base-bas-1-porte", width: 600 }] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const fr = built.doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.layout === "door")!;
    const flipped = doc(withDoorFlipped(built.doc, `${fr.id}#0`));
    const synced = syncKitchenPlans(built.doc, flipped);
    expect(kitchenPlanIn(synced, base.id)!.runs!.A![0]!.side).toBe("right");
    // Made again (an OK in a run): still on the right.
    const again = withKitchenBuilt(synced, base.id, {});
    if (typeof again === "string") throw new Error(again);
    expect(again.doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.layout === "door")!.side).toBe("right");
  });
});

describe("les portes d'une Répartition supprimées à la main", () => {
  it("ne reviennent pas quand la Répartition est enregistrée de nouveau (une étagère, une cloison ajoutée)", async () => {
    const { removeWithShelves } = await import("../../frontend/src/document/shelf-removal");
    const made = partition({ gap: 3, thickness: 18, handles: true });
    const door = doorsOf(made);
    const { next } = removeWithShelves(made, [door.id]);
    expect(next.features.some((f) => f.type === "niche" && f.fill === "doors")).toBe(false);
    // Its step asks for none any more: the next save of the Répartition makes none.
    const sketch = next.features.find((f): f is SketchFeature => f.id === "sk1")!;
    expect(sketch.offsets?.[0]?.step).not.toHaveProperty("doors");
    const again = syncPartitionDoors(next, "sk1");
    expect(again.features.some((f) => f.type === "niche" && f.fill === "doors")).toBe(false);
  });
});

describe("porte d'un caisson : vers le haut, le bas ou un côté", () => {
  it("une porte relevable se dit vers le haut ; elle s'ouvre vers le bas (abattant) ou sur le côté ; deux portes, non", () => {
    const lift = model({ ...fronts("door"), side: "top" });
    expect(doorOf(lift, "fr1")).toMatchObject({ kind: "fronts", hinge: null, lift: "top" });
    const flap = withDoorHinge(lift, "fr1", "bottom") as CadDocument;
    expect((flap.features.find((f) => f.id === "fr1") as FrontsFeature).side).toBe("bottom");
    const swing = withDoorHinge(flap, "fr1", "left") as CadDocument;
    expect(doorOf(swing, "fr1")).toMatchObject({ hinge: "left", lift: null });
    expect(withDoorHinge(swing, "fr1", "top")).not.toBeTypeOf("string");
    expect(withDoorHinge(model(fronts("doors")), "fr1", "top")).toMatch(/porte seule/);
  });
});

describe("porte de Répartition : vers le haut ou le bas", () => {
  it("réglée dans le panneau ou au clic droit, une porte s'ouvre vers le haut ou le bas, ses voisines comme avant ; sa poignée suit", () => {
    // From the panel: « Porte 1 » vers le haut, « Porte 2 » vers le bas.
    const set = partition({ gap: 4, thickness: 19, handles: true, hinges: ["top", "bottom", "left", "right"] });
    expect(handles(set)).toEqual(["bottom", "top", "right", "left"]);
    const id = doorsOf(set).id;
    expect(doorOf(set, `${id}#0`)).toMatchObject({ kind: "partition", lift: "top" });
    // From the menu of door 3: a flap; the others kept.
    const flap = doc(withDoorHinge(set, `${id}#2`, "bottom"));
    expect(handles(flap)).toEqual(["bottom", "top", "top", "left"]);
  });
});
