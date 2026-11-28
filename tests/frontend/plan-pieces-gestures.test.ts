/** Les gestes de la 3D sur les pièces d'un plan : cachées, elles le restent ; tournées, symétrisées, déformées : refusé, avec la raison ; leurs cotes changées passent au plan. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { syncKitchenPlans } from "../../frontend/src/document/kitchen-sync";
import { isBodyHidden, setHidden } from "../../frontend/src/document/operations";
import { planOwner, plannedRefusal } from "../../frontend/src/document/plan-owned";
import { createReferencePlate, type CadDocument, type SketchFeature } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;
function kitchen(asCaissons: boolean) {
  const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "I" });
  const built = withKitchenBuilt(made.doc, made.id, { asCaissons, runs: { A: [{ ...newItem([], "base-bas-1-porte", 600), id: "u1" }, { ...newItem([], "wall-haut-1-porte", 600), id: "u2" }] } });
  if (typeof built === "string") throw new Error(built);
  return { doc: asCaissons ? withCaissonsPlaced(built.doc, made.id).doc : built.doc, plan: made.id };
}

describe("gestes de la 3D sur les pièces d'un plan", () => {
  it("un meuble du plan caché le reste quand la cuisine est refaite", () => {
    const { doc, plan } = kitchen(false);
    const cabinet = doc.features.find((f) => f.type === "cabinet")!;
    const hidden = setHidden(doc, [cabinet.id], true);
    const again = withKitchenBuilt(hidden, plan, { worktopHeight: 910 });
    if (typeof again === "string") throw new Error(again);
    const now = again.doc.features.find((f) => f.type === "cabinet" && f.name === cabinet.name)!;
    expect(isBodyHidden(again.doc, now.id)).toBe(true);
  });

  it("un panneau d'un caisson en Répartition caché le reste quand son caisson est refait", () => {
    const { doc, plan } = kitchen(true);
    const sketch = kitchenPlanIn(doc, plan)!.runs!.A!.find((i) => i.id === "u1")!.furnished!;
    const board = doc.features.find((f) => f.type === "extrude" && f.sketch === sketch && /^Côté/.test(f.name))!;
    const hidden = setHidden(doc, [board.id], true);
    // Made wider: its Répartition made again, its boards with it.
    const wide = withKitchenBuilt(hidden, plan, { runs: { ...kitchenPlanIn(hidden, plan)!.runs, A: kitchenPlanIn(hidden, plan)!.runs!.A!.map((i) => (i.id === "u1" ? { ...i, width: 700 } : i)) } });
    if (typeof wide === "string") throw new Error(wide);
    // Its sides numbered again with the others: one of its two is still hidden, the other shown.
    const sides = wide.doc.features.filter((f) => f.type === "extrude" && f.sketch === sketch && /^Côté/.test(f.name));
    expect(sides.map((f) => isBodyHidden(wide.doc, f.id))).toEqual([true, false]);
  });

  it("tourner, symétriser ou déformer une pièce du plan est refusé, avec où la changer ; une pièce à part, non", () => {
    const { doc } = kitchen(false);
    const cabinet = doc.features.find((f) => f.type === "cabinet")!;
    expect(planOwner(doc, cabinet.id)).toBe("cuisine");
    expect(plannedRefusal(doc, [cabinet.id], "sa rotation")).toMatch(/fait par le Plan de cuisine : ce geste \(sa rotation\) serait perdu.*bande du linéaire/);
    const alone = { ...doc, features: [...doc.features, { ...cabinet, id: "cbX", name: "À part" }] } as CadDocument;
    expect(plannedRefusal(alone, ["cbX"], "sa rotation")).toBeNull();
  });

  it("la profondeur d'un caisson en Répartition et la hauteur d'un haut changées dans la 3D passent au plan", () => {
    const { doc, plan } = kitchen(true);
    const items = kitchenPlanIn(doc, plan)!.runs!.A!;
    const [low, high] = [items.find((i) => i.id === "u1")!, items.find((i) => i.id === "u2")!];
    const step = (s: SketchFeature, patch: { depth?: number; height?: number }) => ({ ...s, offsets: s.offsets!.map((r) => (r.step?.kind === "partition" ? ({ ...r, step: { ...r.step, ...(patch.depth ? { depth: r.step.depth! + patch.depth } : {}), input: { ...r.step.input, ...(patch.height ? { height: r.step.input.height + patch.height } : {}) } } } as typeof r) : r)) });
    const sk = (id: string) => doc.features.find((f): f is SketchFeature => f.id === id)!;
    const changed = { ...doc, features: doc.features.map((f) => (f.id === low.furnished ? step(sk(low.furnished!), { depth: -80 }) : f.id === high.furnished ? step(sk(high.furnished!), { height: 100 }) : f)) };
    const synced = syncKitchenPlans(doc, changed);
    const now = kitchenPlanIn(synced, plan)!.runs!.A!;
    expect(now.find((i) => i.id === "u1")!.depth).toBe((low.depth ?? 580) - 80);
    expect(now.find((i) => i.id === "u2")!.height).toBeGreaterThan(0);
  });
});

describe("copie liée et pièce seule sur une pièce du plan", () => {
  it("refusées pour une pièce du plan de cuisine ou de dressing, avec la raison", async () => {
    const { withPlan, withZonePartition } = await import("../../frontend/src/document/plan-layout");
    const { PLAN, planZones } = await import("../../frontend/src/document/plan-shapes");
    const { doc } = kitchen(false);
    const side = `${doc.features.find((f) => f.type === "cabinet")!.id}#0`;
    expect(plannedRefusal(doc, [side], "son déplacement seul")).toMatch(/Plan de cuisine : ce geste \(son déplacement seul\) serait perdu/);
    const settings = { ...PLAN, model: "I" as const, lengthA: 2000, height: 2200 };
    const made = withPlan(empty(), settings);
    const zone = withZonePartition(made.doc, made.id, planZones(settings)[0]!);
    if (typeof zone === "string") throw new Error(zone);
    const panel = zone.doc.features.find((f) => f.type === "extrude" && f.sketch === zone.sketch)!;
    expect(plannedRefusal(zone.doc, [panel.id], "sa copie liée")).toMatch(/Plan de dressing : ce geste \(sa copie liée\) serait perdu/);
  });
});

describe("une modification faite sur une pièce d'un meuble du plan reste la sienne", () => {
  it("une façade déformée seule, puis déplacée : la cuisine refaite, elle l'est toujours, sur la façade du même meuble", () => {
    const { doc, plan } = kitchen(false);
    const fronts = doc.features.find((f) => f.type === "fronts")!;
    const shaped = { ...doc, features: [...doc.features,
      { id: "md1", type: "modifier", name: "Déformation 1", target: `${fronts.id}#0`, kind: "face-scale", amount: 0, face: { ref: { normal: [0, -1, 0], point: [0, 0, 0] }, scale: [0.9, 1] } },
      { id: "mv9", type: "move", name: "Déplacement 9", target: "md1", translate: [0, -5, 0] },
    ] } as unknown as CadDocument;
    const again = withKitchenBuilt(shaped, plan, { worktopHeight: 910 });
    if (typeof again === "string") throw new Error(again);
    const now = again.doc.features.find((f) => f.type === "fronts" && f.name === fronts.name)!;
    const md = again.doc.features.find((f) => f.type === "modifier") as { target: string } | undefined;
    expect(md?.target).toBe(`${now.id}#0`);
    const mv = again.doc.features.find((f) => f.type === "move") as { target: string } | undefined;
    expect(mv?.target).toBe((again.doc.features.find((f) => f.type === "modifier") as { id: string }).id);
  });

  it("un panneau d'un caisson en Répartition déplacé seul le reste quand son caisson est refait plus large", () => {
    const { doc, plan } = kitchen(true);
    const sketch = kitchenPlanIn(doc, plan)!.runs!.A!.find((i) => i.id === "u1")!.furnished!;
    const shelf = doc.features.find((f) => f.type === "extrude" && f.sketch === sketch && /^Étagère/.test(f.name))!;
    const moved = { ...doc, features: [...doc.features, { id: "mv1", type: "move", name: "Déplacement 1", target: shelf.id, translate: [0, -20, 0] }] } as CadDocument;
    const wide = withKitchenBuilt(moved, plan, { runs: { ...kitchenPlanIn(moved, plan)!.runs, A: kitchenPlanIn(moved, plan)!.runs!.A!.map((i) => (i.id === "u1" ? { ...i, width: 700 } : i)) } });
    if (typeof wide === "string") throw new Error(wide);
    const mv = wide.doc.features.find((f) => f.id === "mv1") as { target: string } | undefined;
    expect(mv).toBeDefined();
    expect(wide.doc.features.find((f) => f.id === mv!.target)?.name).toMatch(/^Étagère/);
  });
});
