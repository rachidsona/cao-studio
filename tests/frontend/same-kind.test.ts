/** « Sélectionner tout pareil » : les pièces de la même sorte, de ce mur ou du projet — sur des meubles et des caissons en Répartition. */
import { describe, expect, it } from "vitest";
import { withCaissonsPlaced } from "../../frontend/src/document/cabinet-furnish";
import { withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { KITCHEN_PLAN } from "../../frontend/src/document/kitchen-plan-shapes";
import { kindOf, sameKind } from "../../frontend/src/document/same-kind";
import { createReferencePlate, type CadDocument, type NicheFeature } from "../../frontend/src/document/types";
import { newItem } from "../../frontend/src/features/kitchen-run-items";
import { nichePartsIn } from "../../frontend/src/features/niche-parts";

const empty = () => ({ ...createReferencePlate(), features: [] }) as unknown as CadDocument;

describe("tout pareil", () => {
  it("les portes et les façades de tiroirs des caissons en Répartition, chacune avec les siennes, sur ce mur", () => {
    const made = withKitchenPlan(empty(), { ...KITCHEN_PLAN, model: "L-left" });
    const items = [{ ...newItem([], "base-bas-1-porte", 400), id: "u1" }, { ...newItem([], "base-bas-2-tiroirs-et-casserolier", 600), id: "u2" }, { ...newItem([], "base-bas-1-porte", 400), id: "u3" }];
    const built = withKitchenBuilt(made.doc, made.id, { asCaissons: true, runs: { A: items, B: [{ ...newItem([], "base-bas-1-porte", 400), id: "v1" }] } });
    if (typeof built === "string") throw new Error(built);
    const doc = withCaissonsPlaced(built.doc, made.id).doc;
    const parts = doc.features.filter((f): f is NicheFeature => f.type === "niche").flatMap((f) => nichePartsIn(doc.features, f).map((p, i) => [`${f.id}#${i}`, p.name] as const));
    const shown = [...parts.map(([id]) => id), ...doc.features.filter((f) => f.type === "extrude").map((f) => f.id)];
    const doors = parts.filter(([, name]) => /^Porte/.test(name)).map(([id]) => id);
    const drawers = parts.filter(([, name]) => /^Façade tiroir/.test(name)).map(([id]) => id);
    expect(doors.length).toBeGreaterThanOrEqual(3);
    expect(kindOf(doc, doors[0]!).word).toBe("porte");
    expect(kindOf(doc, drawers[0]!).word).toBe("façade tiroir");
    expect(sameKind(doc, shown, doors[0]!, "all").sort()).toEqual([...doors].sort());
    expect(sameKind(doc, shown, drawers[0]!, "all").sort()).toEqual([...drawers].sort());
    // On its wall: the doors of A, not that of B.
    const wall = sameKind(doc, shown, doors[0]!, "wall");
    expect(wall.length).toBe(doors.length - 1);
  });
});

describe("navigateur par mur", () => {
  it("les pièces d'un mur dans son dossier, ses pièces seules d'une sorte ensemble, le reste à sa place", async () => {
    const { groupByWall } = await import("../../frontend/src/ui/body-kinds");
    const row = (id: string) => ({ body: { item: { id, name: id }, label: id, history: [] } }) as never;
    const wall = (id: string) => (id.startsWith("a") ? { key: "p/A", name: "Mur A" } : id.startsWith("b") ? { key: "p/B", name: "Mur B" } : null);
    const kind = (id: string) => ({ key: id.replace(/\d+$/, "").slice(1), name: "Plinthes" });
    const out = groupByWall([row("x1"), row("aplinthe1"), { group: { id: "corps:a", name: "Caisson A1", entries: [row("acaisson1")] } } as never, row("bplinthe1"), row("aplinthe2")], wall, kind);
    expect(out.map((e: any) => ("group" in e ? e.group.name : e.body.item.id))).toEqual(["x1", "Mur A", "Mur B"]);
    const a = (out[1] as any).group.entries;
    expect(a.map((e: any) => ("group" in e ? e.group.name : e.body.item.id))).toEqual(["Plinthes", "Caisson A1"]);
    expect(a[0].group.entries.map((e: any) => e.body.item.id)).toEqual(["aplinthe1", "aplinthe2"]);
  });
});

describe("navigateur par mur : un meuble fait planche par planche", () => {
  it("ses planches (« Nom — dessous », « Nom — côté »…) dans son dossier, pas mêlées aux autres", async () => {
    const { groupByWall } = await import("../../frontend/src/ui/body-kinds");
    const row = (id: string, name: string) => ({ body: { item: { id, name }, label: name, history: [] } }) as never;
    const out = groupByWall([row("b1", "Caisson haut d'angle en L B — dessous"), row("b2", "Caisson haut d'angle en L B — côté"), row("b3", "Plinthe B")], () => ({ key: "p/B", name: "Cuisine — Mur B" }), (id) => ({ key: id, name: id }));
    const inside = (out[0] as any).group.entries;
    expect(inside.map((e: any) => ("group" in e ? e.group.name : e.body.item.id))).toEqual(["Caisson haut d'angle en L B", "b3"]);
  });
});
