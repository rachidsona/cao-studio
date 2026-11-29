/** Parametric cabinet: every part is a board of its own, the parts never overlap, and they follow the dimensions. */
import { beforeAll, describe, expect, it } from "vitest";
import { bodyLabel } from "../../frontend/src/document/operations";
import { createReferencePlate, type CabinetFeature, type CadDocument, type FrontsFeature } from "../../frontend/src/document/types";
import { frontsParts } from "../../frontend/src/features/fronts-parts";
import { parseDocument } from "../../frontend/src/document/validate";
import { cabinetParts, cabinetProblem, type CabinetPart } from "../../frontend/src/features/cabinet-parts";
import { bodyMetrics } from "../../frontend/src/geometry/kernel";
import { Recomputer } from "../../frontend/src/history/recompute";
import { setupKernel } from "./kernel-setup";

beforeAll(setupKernel);

/** Kitchen base unit 600 × 720 × 560, 18 mm boards, 3 mm back screwed on, one shelf, 100 mm plinth. */
const base = (over: Partial<CabinetFeature> = {}): CabinetFeature => ({
  id: "cb",
  type: "cabinet",
  name: "Caisson 1",
  origin: [0, 0, 0],
  width: 600,
  height: 720,
  depth: 560,
  thickness: 18,
  back: "applied",
  backThickness: 3,
  shelves: 1,
  plinth: 100,
  construction: "sides-through",
  ...over,
});

const volume = (p: CabinetPart) => (p.to[0] - p.from[0]) * (p.to[1] - p.from[1]) * (p.to[2] - p.from[2]);
const overlapVolume = (a: CabinetPart, b: CabinetPart) =>
  [0, 1, 2].reduce((v, i) => v * Math.max(0, Math.min(a.to[i]!, b.to[i]!) - Math.max(a.from[i]!, b.from[i]!)), 1);
const part = (parts: CabinetPart[], name: string) => parts.find((p) => p.name === name)!;

describe("pièces d'un caisson", () => {
  it("côtés pleine hauteur jusqu'au sol, dessous sur le socle, fond vissé, étagère au milieu", () => {
    const parts = cabinetParts(base());
    expect(parts.map((p) => p.name)).toEqual(["Côté gauche", "Côté droit", "Dessous", "Dessus", "Fond", "Étagère 1"]);
    expect(part(parts, "Côté gauche")).toEqual({ name: "Côté gauche", from: [0, 0, 0], to: [18, 557, 720] });
    expect(part(parts, "Dessous")).toEqual({ name: "Dessous", from: [18, 0, 100], to: [582, 557, 118] });
    expect(part(parts, "Fond")).toEqual({ name: "Fond", from: [0, 557, 100], to: [600, 560, 720] });
    const shelf = part(parts, "Étagère 1");
    expect((shelf.from[2] + shelf.to[2]) / 2).toBeCloseTo((118 + 702) / 2, 9); // centred between bottom and top
  });

  it("aucune matière partagée entre deux pièces, quelle que soit la construction", () => {
    for (const over of [{}, { construction: "top-bottom-through" as const }, { back: "inset" as const, shelves: 3 }, { plinth: 0, back: "none" as const }]) {
      const parts = cabinetParts(base(over));
      for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) expect(overlapVolume(parts[i]!, parts[j]!)).toBe(0);
    }
  });

  it("dessus et dessous passants : pleine largeur, les côtés entre eux", () => {
    const parts = cabinetParts(base({ construction: "top-bottom-through", plinth: 0 }));
    expect(part(parts, "Dessus").from[0]).toBe(0);
    expect(part(parts, "Dessus").to[0]).toBe(600);
    expect(part(parts, "Côté gauche").from[2]).toBe(18);
    expect(part(parts, "Côté gauche").to[2]).toBe(702);
  });

  it("refuse des cotes impossibles avec une explication", () => {
    expect(cabinetProblem(base({ width: 30 }))).toMatch(/largeur/);
    expect(cabinetProblem(base({ shelves: 1.5 }))).toMatch(/entier/);
    expect(cabinetProblem(base({ height: 150 }))).toMatch(/hauteur/);
    expect(cabinetParts(base({ width: 30 }))).toEqual([]);
  });
});

describe("caisson dans le modèle", () => {
  const doc = (over: Partial<CabinetFeature> = {}): CadDocument => ({ format: "cao-studio", schemaVersion: 2, units: "mm", parameters: {}, features: [base(over)] });

  it("un corps par pièce, de volume exact, nommés par pièce", () => {
    const r = new Recomputer();
    const result = r.recompute(doc());
    expect(result.statuses[0]).toMatchObject({ state: "ok" });
    expect(result.bodies).toHaveLength(6);
    const parts = cabinetParts(base());
    result.bodies.forEach((id, i) => {
      const out = r.output(id);
      if (out?.kind !== "solid") throw new Error("solid expected");
      expect(bodyMetrics(out.shape).volume).toBeCloseTo(volume(parts[i]!), 3);
    });
    expect(bodyLabel(doc(), "cb#0")).toBe("Caisson 1 — Côté gauche");
    expect(bodyLabel(doc(), "cb#5")).toBe("Caisson 1 — Étagère 1");
    r.dispose();
  });

  it("des cotes impossibles donnent une erreur claire ; le document se relit", () => {
    const r = new Recomputer();
    expect(r.recompute(doc({ width: 20 })).statuses[0]).toMatchObject({ state: "error", message: expect.stringMatching(/largeur/) });
    r.dispose();
    const d = doc();
    expect(parseDocument(JSON.parse(JSON.stringify(d))).features[0]).toEqual(d.features[0]);
    const bad = JSON.parse(JSON.stringify(d));
    bad.features[0].back = "colle";
    expect(() => parseDocument(bad)).toThrow(/type de fond/);
  });
});

describe("caisson d'évier : deux traverses à la place du dessus", () => {
  const rails = base({ top: "rails", shelves: 0 });
  const named = (f: CabinetFeature, name: string) => cabinetParts(f).find((p) => p.name === name)!;

  it("n'a plus de dessus, et le milieu reste ouvert pour la cuve", () => {
    const names = cabinetParts(rails).map((p) => p.name);
    expect(names).toEqual(["Côté gauche", "Côté droit", "Dessous", "Traverse avant", "Fond", "Traverse arrière"]);
    const [front, back] = [named(rails, "Traverse avant"), named(rails, "Traverse arrière")];
    expect([front.from[1], front.to[1]]).toEqual([0, 100]);
    // The back rail on its edge, 18 thick against the back.
    expect([back.from[1], back.to[1]]).toEqual([539, 557]);
    expect(back.from[1] - front.to[1]).toBe(439);
  });

  it("les traverses vont d'un côté à l'autre, à la hauteur du dessus : l'avant couchée, l'arrière debout, 10 cm de haut", () => {
    const top = named(base(), "Dessus");
    const front = named(rails, "Traverse avant");
    expect([front.from[0], front.to[0], front.from[2], front.to[2]]).toEqual([top.from[0], top.to[0], top.from[2], top.to[2]]);
    const back = named(rails, "Traverse arrière");
    expect([back.from[0], back.to[0], back.from[2], back.to[2]]).toEqual([top.from[0], top.to[0], top.to[2] - 100, top.to[2]]);
  });

  it("la traverse avant se met debout, sur chant contre l'avant comme l'arrière ; les tiroirs passent dessous", () => {
    const edge = { ...rails, railFront: "edge" as const };
    const front = named(edge, "Traverse avant");
    const back = named(edge, "Traverse arrière");
    expect([front.from[1], front.to[1]]).toEqual([0, 18]);
    expect([front.from[2], front.to[2]]).toEqual([back.from[2], back.to[2]]);
    expect(cabinetParts(edge).map((p) => p.name)).toEqual(cabinetParts(rails).map((p) => p.name));
    const fronts: FrontsFeature = { id: "fr", type: "fronts", name: "Façades", cabinet: edge.id, layout: "drawers", drawers: 3, mount: "overlay", gap: 3, thickness: 19, hinges: true, handles: true };
    const boxes = frontsParts(fronts, edge).filter((p) => p.name.startsWith("Tiroir 1 "));
    expect(boxes.length).toBeGreaterThan(0);
    for (const b of boxes) expect(Math.max(b.from[2], b.to[2])).toBeLessThanOrEqual(front.from[2]);
    expect(() => parseDocument({ ...createReferencePlate(), features: [edge] })).not.toThrow();
    expect(() => parseDocument({ ...createReferencePlate(), features: [{ ...edge, railFront: "biais" }] })).toThrow(/traverse avant/);
  });

  it("garde le numéro des autres pièces : le fond reste le fond", () => {
    expect(cabinetParts(rails).findIndex((p) => p.name === "Fond")).toBe(cabinetParts(base()).findIndex((p) => p.name === "Fond"));
  });

  it("un caisson peu profond garde un passage entre ses traverses", () => {
    const shallow = base({ top: "rails", depth: 150, shelves: 0 });
    expect(named(shallow, "Traverse arrière").from[1]).toBeGreaterThan(named(shallow, "Traverse avant").to[1]);
  });

  it("se relit depuis un fichier, et refuse un haut inconnu", () => {
    const write = (top: string) => ({ ...createReferencePlate(), features: [{ ...rails, top }] });
    expect(() => parseDocument(write("rails"))).not.toThrow();
    expect(() => parseDocument(write("grille"))).toThrow();
  });
});

describe("côtés et étagères à leur épaisseur", () => {
  it("une niche à côtés de 30 mm : les côtés à 30, le dessus, le dessous et les étagères entre eux, sans chevauchement", () => {
    const parts = cabinetParts(base({ sideThickness: 30, shelfThickness: 25, shelves: 2, dividers: 1, back: "inset", backThickness: 8 }));
    const side = part(parts, "Côté gauche");
    expect(side.to[0] - side.from[0]).toBe(30);
    expect(part(parts, "Côté droit").from[0]).toBe(570);
    expect(part(parts, "Dessous").from[0]).toBe(30);
    expect(part(parts, "Fond").from[0]).toBe(30);
    const shelf = part(parts, "Étagère 1");
    expect(shelf.to[2] - shelf.from[2]).toBe(25);
    expect(shelf.from[0]).toBe(30);
    // The upright board keeps the carcass's thickness; the two bays share the rest.
    const divider = part(parts, "Cloison 1");
    expect(divider.to[0] - divider.from[0]).toBe(18);
    expect(part(parts, "Étagère 2").to[0]).toBeCloseTo(570);
    for (let i = 0; i < parts.length; i++) for (let j = i + 1; j < parts.length; j++) expect(overlapVolume(parts[i]!, parts[j]!)).toBeLessThan(1e-6);
  });

  it("sans réglage : l'épaisseur du caisson, comme avant", () => {
    expect(cabinetParts(base({ sideThickness: 18, shelfThickness: 18 }))).toEqual(cabinetParts(base()));
  });

  it("des côtés trop épais pour la largeur sont refusés", () => {
    expect(cabinetProblem(base({ width: 100, sideThickness: 50 }))).toMatch(/côtés/);
  });

  it("les façades encastrées et les coulisses suivent l'épaisseur des côtés", () => {
    const cabinet = base({ sideThickness: 30 });
    const fronts: FrontsFeature = { id: "fr", type: "fronts", name: "Façades", cabinet: "cb", layout: "door", drawers: 1, mount: "inset", gap: 2, thickness: 19, hinges: true, handles: false };
    const door = frontsParts(fronts, cabinet)[0]!;
    expect(door.from[0]).toBe(32);
    expect(door.to[0]).toBe(568);
  });
});
