/** Toutes les portes des caissons de cuisine sont leurs façades (outil Façades) : colonne four, porte d'angle de l'Implantation. */
import { describe, expect, it } from "vitest";
import { kitchenPlanIn, withKitchenBuilt, withKitchenPlan } from "../../frontend/src/document/kitchen-floor";
import { kitchenPlan } from "../../frontend/src/document/kitchen-plan";
import { syncKitchenPlans } from "../../frontend/src/document/kitchen-sync";
import { kitchenFromPlan } from "../../frontend/src/document/kitchen-plan-build";
import { KITCHEN_PLAN, kitchenSizes } from "../../frontend/src/document/kitchen-plan-shapes";
import { createReferencePlate, type CabinetFeature, type CadDocument, type FrontsFeature, type KitchenFloorPlan } from "../../frontend/src/document/types";
import { frontsParts } from "../../frontend/src/features/fronts-parts";
import { drillings } from "../../frontend/src/features/fronts-drillings";
import { cabinetPartNames } from "../../frontend/src/features/cabinet-parts";
import { KITCHEN } from "../../frontend/src/features/kitchen-layout";
import { modelOf, newItem, surroundFridge } from "../../frontend/src/features/kitchen-run-items";
import { CATALOG } from "../../frontend/src/document/kitchen-catalog";
import { turnedBox } from "../../frontend/src/features/turn-clear";
import { APPLIANCE_COLUMNS, SHELF_VENT, columnBlinds, columnFronts, columnLines, columnSlots, columnUnit, lifts } from "../../frontend/src/features/appliance-columns";

/** A cabinet's door, as it stands in the model. */
const doorOf = (fr: FrontsFeature, cab: CabinetFeature) => {
  const part = frontsParts(fr, cab)[0]!;
  return turnedBox([part.from, part.to], cab.rotation ?? 0, cab.origin);
};

describe("portes de cuisine en façades", () => {
  it("la colonne four a deux portes, ses façades : sous le four et au-dessus, sans le couvrir", () => {
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], "app-oven-column", 600)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const doc = built.doc;
    const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith("Colonne four"))!;
    const fronts = doc.features.filter((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id);
    expect(fronts.map((f) => f.name)).toEqual([`Façades ${cab.name}`, `Façades ${cab.name} (2)`]);
    const [over, under] = fronts.map((f) => doorOf(f, cab));
    const oven = doc.features.find((f) => f.type === "appliance" && f.name === "Four (colonne)")!;
    const [ovenLow, ovenHigh] = oven.type === "appliance" ? [oven.origin[2], oven.origin[2] + oven.height] : [0, 0];
    expect(over![0][2]).toBeGreaterThanOrEqual(ovenHigh);
    expect(under![1][2]).toBeLessThanOrEqual(ovenLow);
    expect(over![1][2]).toBeCloseTo(cab.height - 1.5, 3);
    expect(doc.features.some((f) => f.type === "extrude" && /^Porte/.test(f.name))).toBe(false);
  });

  it("chaque colonne d'appareils : ses appareils à leur cote, ses façades autour, sans rien chevaucher ; le micro-ondes à portée", () => {
    for (const column of APPLIANCE_COLUMNS) {
      const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], column.model, 600)] }, made: {} });
      const built = withKitchenBuilt(base.doc, base.id, {});
      if (typeof built === "string") throw new Error(built);
      const doc = built.doc;
      const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith(column.name))!;
      expect(cab, column.name).toBeDefined();
      const doors = doc.features.filter((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id).map((f) => doorOf(f, cab));
      const all = doc.features.filter((f) => f.type === "appliance");
      expect(all.length, column.name).toBe(column.stack.length);
      // (A freestanding microwave stands behind its lift-up door: that one is meant to be in front of it.)
      const apps = all.filter((f) => f.type === "appliance" && f.model !== "microwave-free").map((f) => (f.type === "appliance" ? [f.origin[2], f.origin[2] + f.height] : [0, 0]));
      // Every front built (none refused), none over an appliance or another front; all within the column.
      expect(doors.length, column.name).toBeGreaterThanOrEqual(1);
      const spans: [number, number][] = [...doors.map((d): [number, number] => [d[0][2], d[1][2]]), ...apps.map(([a, b]): [number, number] => [a!, b!])].sort((a, b) => a[0] - b[0]);
      for (let i = 1; i < spans.length; i++) expect(spans[i]![0], `${column.name} ${i}`).toBeGreaterThanOrEqual(spans[i - 1]![1] - 1e-6);
      expect(spans[0]![0]).toBeGreaterThanOrEqual(cab.plinth);
      expect(spans.at(-1)![1]).toBeLessThanOrEqual(cab.height);
      // The microwave within reach (85 to 137,2 cm), but under an oven: lower, as some notices allow.
      for (const s of columnSlots(column).filter((s) => s.appliance.startsWith("microwave") && column.model !== "app-microwave-oven-column")) {
        expect(s.bottom, column.name).toBeGreaterThanOrEqual(850);
        expect(s.bottom, column.name).toBeLessThanOrEqual(1372);
      }
    }
  });

  it("sous le four, un tiroir et deux casseroliers au choix, là où ils tiennent ; sinon ce que le modèle met", () => {
    const fronts = (model: string, layout?: "door" | "drawers" | "doors") => {
      const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [{ ...newItem([], model, 600), ...(layout ? { layout } : {}) }] }, made: {} });
      const built = withKitchenBuilt(base.doc, base.id, {});
      if (typeof built === "string") throw new Error(built);
      return built.doc.features.filter((f): f is FrontsFeature => f.type === "fronts");
    };
    // The oven column, as the base units' fronts: a door, a drawer over a door, or a drawer over two pan drawers (1 : 2 : 2).
    const s = kitchenSizes({ ...KITCHEN_PLAN });
    expect(fronts("app-oven-column").map((f) => f.layout)).toEqual(["door", "door"]);
    expect(fronts("app-oven-column").map((f) => f.rise).sort((a, b) => a![0] - b![0])[0]).toEqual([s.plinth + 1.5, s.base - 1.5]);
    expect(fronts("app-oven-column", "drawers").find((f) => f.layout === "drawers")).toMatchObject({ drawers: 3, drawerShares: [1, 2, 2], rise: [s.plinth + 1.5, s.base - 1.5] });
    expect(fronts("app-oven-column", "doors").map((f) => [f.layout, f.drawers])).toEqual([["door", 3], ["door", 3], ["drawers", 1]]);
    // The microwave column (its microwave a drawer higher): a drawer over two pan drawers and one drawer more by its model; a door if chosen, the drawer still over it.
    expect(fronts("app-microwave-column").filter((f) => f.layout === "drawers").map((f) => f.drawers)).toEqual([3, 1]);
    expect(fronts("app-microwave-column", "door").filter((f) => f.layout === "drawers").map((f) => f.drawers)).toEqual([1]);
    // Kept by the plan when it follows the 3D: a column's fronts are not copied back on its unit.
    for (const layout of [undefined, "drawers"] as const) {
      const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [{ ...newItem([], "app-microwave-column", 600), ...(layout ? { layout } : {}) }] }, made: {} });
      const built = withKitchenBuilt(base.doc, base.id, {});
      if (typeof built === "string") throw new Error(built);
      expect(kitchenPlanIn(syncKitchenPlans(base.doc, built.doc), base.id)!.runs!.A![0]!.layout, String(layout)).toBe(layout);
    }
    // Under a microwave at 47 cm, no room for them: its one drawer stays.
    expect(fronts("app-microwave-oven-column", "drawers").find((f) => f.layout === "drawers")).toMatchObject({ drawers: 1 });
  });

  it("le fond d'une colonne d'appareils est ouvert derrière eux, entre ses côtés, du bas du premier au haut du dernier", () => {
    for (const column of APPLIANCE_COLUMNS) {
      const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], column.model, 600)] }, made: {} });
      const built = withKitchenBuilt(base.doc, base.id, {});
      if (typeof built === "string") throw new Error(built);
      const doc = built.doc;
      const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith(column.name))!;
      const cut = doc.features.find((f) => f.type === "machining" && f.name === `Aération ${cab.name}`);
      if (cut?.type !== "machining") throw new Error(`${column.name} : pas d'aération`);
      expect(cut.target, column.name).toBe(`${cab.id}#${cabinetPartNames(cab).indexOf("Fond")}`);
      const op = cut.ops[0]!;
      if (op.kind !== "box") throw new Error("une boîte");
      const slots = columnSlots(column);
      const sz = kitchenSizes({ ...KITCHEN_PLAN });
      const placed = columnSlots(column, { plinth: sz.plinth, base: sz.base });
      expect([op.from[2], op.to[2]], column.name).toEqual([placed[0]!.bottom, Math.max(...placed.map((s) => s.bottom + s.size[1]))]);
      // Across, within the sides; through the back panel's thickness.
      const across = Math.abs(op.to[0] - op.from[0]) > Math.abs(op.to[1] - op.from[1]) ? 0 : 1;
      expect(op.to[across]! - op.from[across]!, column.name).toBeCloseTo(cab.width - 2 * cab.thickness - 20, 3);
      expect(op.to[1 - across]! - op.from[1 - across]!, column.name).toBeCloseTo(cab.backThickness + 2, 3);
    }
  });

  it("chaque appareil d'une colonne sur sa tablette, arrêtée avant le fond pour l'air ; plus d'étagère au milieu du four", () => {
    const shelves = (model: string) => {
      const p = { ...KITCHEN_PLAN, model: "I" as const, lengthA: 3600, rest: { A: "end" as const }, runs: { A: [newItem([], model, 600)] } };
      const layout = kitchenFromPlan(p);
      return { unit: layout.units[0]!, boards: layout.boxes.filter((b) => b.name.startsWith("Tablette")) };
    };
    const oven = shelves("app-oven-column");
    expect(oven.unit.shelves).toBe(0);
    const line = columnLines(kitchenSizes({ ...KITCHEN_PLAN }));
    expect(oven.boards.map((b) => [b.from[2], b.to[2], b.carcass])).toEqual([[line.mid - 18, line.mid, true]]);
    // Short of the back by its back panel and 40 mm of air (wall A: the back towards +y).
    const [y0, y1] = [oven.boards[0]!.from[1], oven.boards[0]!.to[1]];
    expect(Math.round(Math.abs(y1 - y0))).toBe(oven.unit.depth - SHELF_VENT - 2);
    // A compact oven on its warming drawer: one shelf, under the drawer; the oven and the microwave over it: two.
    expect(shelves("app-compact-warmer-column").boards.map((b) => b.to[2])).toEqual([line.mid]);
    expect(shelves("app-oven-microwave-column").boards.map((b) => Math.round(b.to[2] * 10) / 10)).toEqual([line.low, Math.round((line.low + 590 + 18) * 10) / 10]);
  });

  it("les appareils sur les lignes des meubles bas, 5 mm au-dessus de leurs façades, aux cotes de l'étude", () => {
    // Socle 150, bas de 870 : façades des bas 151,5 – 868,5, tiroir du haut 142,2 (1 : 2 : 2).
    expect(columnLines()).toEqual({ low: 728.3, mid: 873.5, high: 1018.7 });
    const bottoms = (model: string) => columnSlots(APPLIANCE_COLUMNS.find((c) => c.model === model)!).map((s) => s.bottom);
    expect(bottoms("app-oven-microwave-column")).toEqual([728.3, 1336.3]);
    expect(bottoms("app-compact-microwave-column")).toEqual([873.5, 1341.5]);
    expect(bottoms("app-compact-warmer-column")).toEqual([873.5, 1013.5]);
    expect(bottoms("app-oven-warmer-column")).toEqual([728.3, 886.3]);
    expect(bottoms("app-microwave-column")).toEqual([1018.7]);
    expect(bottoms("app-microwave-oven-column")).toEqual([475.5, 873.5]);
    // 5 mm of air between each appliance and the fronts round it; the plain oven column's top door too tall to lift up.
    for (const column of APPLIANCE_COLUMNS) {
      const slots = columnSlots(column);
      const fronts = columnFronts(column, 2150);
      const [low, high] = [slots[0]!.bottom, Math.max(...slots.filter((x) => !x.behind).map((x) => x.bottom + x.size[1]))];
      expect(Math.max(...fronts.filter((f) => f.rise[1] <= low).map((f) => f.rise[1])), column.name).toBeCloseTo(low - 5, 3);
      // Over the highest, or over the lift-up door before a niche (3 mm, between two fronts).
      const niche = fronts.find((f) => f.side === "top");
      expect(fronts.at(-1)!.rise[0], column.name).toBeCloseTo(niche ? niche.rise[1] + 3 : high + 5, 3);
    }
    expect(lifts(columnFronts(APPLIANCE_COLUMNS[0]!, 2150).at(-1)!.rise)).toBe(false);
  });

  it("bandeau fixe au-dessus des appareils quand il reste moins de 18 cm", () => {
    const column = APPLIANCE_COLUMNS.find((c) => c.model === "app-oven-compact-column")!;
    const high = Math.max(...columnSlots(column).map((x) => x.bottom + x.size[1])) + 5;
    expect(columnBlinds(column, 2150)).toEqual([]);
    const [[z0, z1]] = columnBlinds(column, 1950) as [[number, number]];
    expect([z0, z1]).toEqual([high, 1948.5]);
    // Not a door of its cabinet: only the block under the appliances is.
    const unit = columnUnit(column, 1950);
    expect(unit.more).toEqual([]);
    expect(unit.rise![1]).toBeLessThan(high);
    // In the plan: a panel before the column, over the compact oven, in the fronts' material.
    const layout = kitchenFromPlan({ ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [{ ...newItem([], "app-oven-compact-column", 600), height: 1950 }] } });
    const blind = layout.boxes.find((b) => b.name.startsWith("Bandeau "))!;
    expect(blind.kind).toBe("panel");
    expect(blind.carcass).toBeUndefined();
    const s = kitchenSizes(KITCHEN_PLAN);
    expect([blind.from[2], blind.to[2]]).toEqual(columnBlinds(column, 1950, { plinth: s.plinth, base: s.base })[0]);
  });

  it("priorités 3 et 4 : charnières par le bout du linéaire, cuisine à gorge, micro-ondes posable derrière sa porte relevable", () => {
    const unitOf = (patch: Partial<KitchenFloorPlan>, model: string) => kitchenFromPlan({ ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], model, 600)] }, ...patch }).units[0]!;
    // Alone at the left end of its run: hinged on the left, its lower door too.
    expect(unitOf({}, "app-oven-column")).toMatchObject({ side: "left", more: [{ side: "left" }] });
    // A handleless kitchen: the block under the oven stops under its gorge, as the base units; the oven stays on its line.
    const s = kitchenSizes(KITCHEN_PLAN);
    const gorge = unitOf({ frontLook: { handles: "gorge" } }, "app-oven-column");
    expect(gorge.more![0]).toMatchObject({ grip: "gorge", rise: [s.plinth + 1.5, s.base - 18 - 30] });
    expect(gorge.grip).toBeUndefined();
    // The oven and a freestanding microwave: its niche of 370 behind a lift-up door of 429, a flap over it.
    const free = APPLIANCE_COLUMNS.find((c) => c.model === "app-oven-free-microwave-column")!;
    expect(columnSlots(free).map((x) => x.bottom)).toEqual([728.3, 1336.3]);
    expect(columnFronts(free, 2150).slice(-2).map((f) => [f.rise, f.side])).toEqual([[[1328.3, 1757.3], "top"], [[1760.3, 2148.5], undefined]]);
    expect(columnUnit(free, 2150)).toMatchObject({ side: "bottom", more: [{ side: "left" }, { side: "top" }] });
    // The top door of a column, over the appliances: its handle near its bottom edge, within reach.
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], "app-microwave-column", 600)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const cab = built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    const top = built.doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id && f.layout === "door" && (f.rise?.[0] ?? 0) > 1200)!;
    const door = frontsParts(top, cab)[0]!;
    const handle = drillings(door, top, [], 0).filter((h) => h.radius < 5).map((h) => h.at[2]);
    expect(handle.length).toBe(2);
    expect((handle[0]! + handle[1]!) / 2).toBeCloseTo(door.from[2] + 150, 3);
  });

  it("le bas tiroir et 2 casseroliers du catalogue a les joints du bloc sous le four de la colonne voisine", () => {
    const entry = CATALOG.find((e) => e.name === "Bas tiroir et 2 casseroliers" && e.width === 600)!;
    expect(entry).toMatchObject({ kind: "base", layout: "drawers", drawers: 3, drawerShares: [1, 2, 2] });
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], modelOf(entry), 600), { ...newItem([], "app-oven-column", 600), layout: "drawers" }] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const cabs = built.doc.features.filter((f): f is CabinetFeature => f.type === "cabinet");
    const parts = cabs.map((c) => {
      const fr = built.doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === c.id && f.layout === "drawers")!;
      return frontsParts(fr, c).filter((x) => x.role?.kind === "drawer").map((x) => [Math.round(x.from[2] * 10) / 10, Math.round(x.to[2] * 10) / 10]);
    });
    expect(parts[1]).toEqual(parts[0]);
  });

  it("le micro-ondes d'un meuble haut : sur le dessous, au modèle peu profond, une porte relevable au-dessus ; trop haut, le plan le dit", () => {
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], "base-bas-1-porte", 600), newItem([], "app-microwave", 600)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const doc = built.doc;
    const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name.startsWith("Micro-ondes"))!;
    const micro = doc.features.find((f) => f.type === "appliance" && f.model === "microwave-builtin")!;
    if (micro.type !== "appliance") throw new Error("pas de micro-ondes");
    // On its bottom board (its front 4 mm over the unit's bottom), shallow enough for the unit, flush with its front.
    expect(micro.origin[2]).toBeCloseTo(cab.origin[2] + 4, 3);
    expect([micro.height, micro.depth]).toEqual([382, 318]);
    expect(micro.depth).toBeLessThanOrEqual(cab.depth);
    const fr = doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id)!;
    expect(fr).toMatchObject({ layout: "door", side: "top" });
    const door = doorOf(fr, cab);
    expect(door[0][2]).toBeGreaterThanOrEqual(micro.origin[2] + micro.height);
    // Its bottom at 146,8 cm: out of easy reach, said.
    expect(kitchenFromPlan(kitchenPlanIn(doc, base.id)!).notes.some((n) => /micro-ondes a son bas à 146,8 cm/.test(n))).toBe(true);
  });

  it("le meuble d'angle de l'Implantation a sa porte en façade, contre son panneau, ses charnières loin de l'angle", () => {
    const plan = kitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN, layout: "L", corner: "unit" }, "melamine-white", "laminate");
    const cab = plan.features.find((f): f is CabinetFeature => f.type === "cabinet" && f.name === "Meuble d'angle B")!;
    const fr = plan.features.find((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id)!;
    expect(fr).toMatchObject({ layout: "door", side: "right" });
    const door = doorOf(fr, cab);
    const panel = plan.layout.boxes.find((b) => b.name === "Panneau d'angle B")!;
    // Wall A along x: the door just right of the panel.
    expect(door[0][0] - panel.to[0]).toBeCloseTo(1.5, 3);
    expect(plan.layout.boxes.some((b) => /^Porte/.test(b.name))).toBe(false);
  });
});

describe("habillage de réfrigérateur dans le Plan de cuisine", () => {
  it("dans les Colonnes : deux côtés toute hauteur, un caisson à portes en haut, le réfrigérateur américain entre eux", async () => {
    const { familyModels } = await import("../../frontend/src/app/kitchen/kitchen-catalog-view");
    expect(familyModels("tall").find((g) => g[0]!.id.startsWith("app-fridge-surround-"))!.map((e) => e.width)).toEqual([700, 800, 900, 968, 1000, 1100, 1200]);
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], "app-fridge-surround", 968)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const doc = built.doc;
    const sides = doc.features.filter((f) => f.type === "extrude" && /^Côté (gauche|droit) habillage/.test(f.name));
    expect(sides.map((f) => (f.type === "extrude" ? f.distance : 0))).toEqual([2300, 2300]);
    const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    expect([cab.width, cab.height, cab.origin[2], cab.depth]).toEqual([968 - 38, 400, 1900, 580]);
    expect(doc.features.find((f): f is FrontsFeature => f.type === "fronts" && f.cabinet === cab.id)!.layout).toBe("doors");
    const fridge = doc.features.find((f) => f.type === "appliance" && f.model === "fridge-american")!;
    expect(fridge.type === "appliance" && [fridge.width, fridge.height, fridge.origin[2]]).toEqual([910, 1870, 0]);
    // No plinth under it: it stands on the floor; as deep as the other columns.
    expect(doc.features.filter((f) => f.type === "extrude" && /^Plinthe/.test(f.name))).toEqual([]);
  });

  it("ses côtés et son réfrigérateur sont de lui : collé par une de ses faces, il bouge en entier, le plan le refait autour de son caisson", async () => {
    const { planUnitCabinet } = await import("../../frontend/src/document/kitchen-plan-add");
    const { syncKitchenPlans } = await import("../../frontend/src/document/kitchen-sync");
    const { glueKey } = await import("../../frontend/src/app/face-glue-tool");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [newItem([], "app-fridge-surround", 968), { ...newItem([{ id: "k1" } as never], "space", 600) }] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const doc = built.doc;
    const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    const side = doc.features.find((f) => f.type === "extrude" && f.name.startsWith("Côté gauche habillage"))!;
    const fridge = doc.features.find((f) => f.type === "appliance" && f.model === "fridge-american")!;
    expect([planUnitCabinet(doc, side.id), planUnitCabinet(doc, fridge.id), planUnitCabinet(doc, cab.id)]).toEqual([cab.id, cab.id, null]);
    // The body of its side and its caisson: one element to glue.
    expect(glueKey(doc, side.id)).toBe(glueKey(doc, `${cab.id}#0`));
    // Its caisson moved 300 mm along the wall: its sides and its fridge come with it.
    const along = (f: { origin?: number[] } | undefined) => f?.origin?.[0] ?? 0;
    const moved = syncKitchenPlans(doc, { ...doc, features: doc.features.map((f) => (f.id === cab.id ? { ...cab, origin: [cab.origin[0] + 300, cab.origin[1], cab.origin[2]] as typeof cab.origin } : f)) });
    const fridgeNow = moved.features.find((f) => f.type === "appliance" && f.model === "fridge-american") as { origin: number[] };
    expect(Math.round(fridgeNow.origin[0]! - along(fridge as never))).toBe(300);
    const sideNow = (name: string) => moved.features.find((f) => f.name === name);
    expect(sideNow(side.name)).toBeDefined();
  });

  it("un seul meuble : son caisson changé dans la 3D, l'habillage le suit ; une de ses pièces supprimée, tout l'habillage part", async () => {
    const { syncKitchenPlans } = await import("../../frontend/src/document/kitchen-sync");
    const { withDeletedFreed } = await import("../../frontend/src/document/kitchen-delete-sync");
    const { deleteFeatures } = await import("../../frontend/src/document/operations");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, runs: { A: [newItem([], "app-fridge-surround", 968)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const doc = built.doc;
    const cab = doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    // Its caisson 35 cm high (it was 40): the sides end where it ends; wider by 10 cm: the surround too.
    const synced = syncKitchenPlans(doc, { ...doc, features: doc.features.map((f) => (f.id === cab.id ? { ...cab, height: 350, width: cab.width + 100 } : f)) });
    const item = kitchenPlanIn(synced, base.id)!.runs!.A![0]!;
    expect([item.height, item.width]).toEqual([2250, 1068]);
    const side = synced.features.find((f) => f.type === "extrude" && f.name.startsWith("Côté gauche habillage"))!;
    expect(side.type === "extrude" && side.distance).toBe(2250);
    // Moved whole (Déplacer, « Le corps entier »): a side takes the surround, by its caisson.
    const { wholeOwner } = await import("../../frontend/src/app/move-whole");
    const sideNow = doc.features.find((f) => f.type === "extrude" && f.name.startsWith("Côté droit habillage"))!;
    expect(wholeOwner(doc, sideNow.id)).toEqual({ kind: "cabinet", id: cab.id });
    // Clicked in the 3D: its unit, chosen in the plan (« Meuble choisi »).
    const { pieceItemOf } = await import("../../frontend/src/document/kitchen-plan-add");
    expect(pieceItemOf(doc, sideNow.id)).toEqual({ plan: base.id, run: "A", item: kitchenPlanIn(doc, base.id)!.runs!.A![0]!.id });
    // A side deleted: the surround goes whole, its room kept free.
    const left = doc.features.find((f) => f.type === "extrude" && f.name.startsWith("Côté gauche habillage"))!;
    const gone = withDeletedFreed(doc, deleteFeatures(doc, [left.id]).next);
    expect(kitchenPlanIn(gone, base.id)!.runs!.A!.map((i) => i.model)).toEqual(["space"]);
    expect(gone.features.some((f) => f.name.startsWith("Côté droit habillage") || (f.type === "appliance" && f.model === "fridge-american") || f.type === "cabinet")).toBe(false);
  });

  it("son caisson s'aménage (une Répartition) : l'habillage reste, ses côtés et son réfrigérateur, le caisson à sa place", async () => {
    const { withCabinetFurnished } = await import("../../frontend/src/document/cabinet-furnish");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, runs: { A: [{ ...newItem([], "app-fridge-surround", 968), fridge: 1800 }] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const cab = built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    const made = withCabinetFurnished(built.doc, cab.id);
    if (typeof made === "string") throw new Error(made);
    const doc = made.doc;
    expect(doc.features.some((f) => f.type === "cabinet")).toBe(false);
    expect(doc.features.filter((f) => f.name.startsWith("Côté gauche habillage") || f.name.startsWith("Côté droit habillage")).length).toBe(2);
    const fridge = doc.features.find((f) => f.type === "appliance" && f.model === "fridge-american")!;
    expect(fridge.type === "appliance" && fridge.height).toBe(1800);
    // The Répartition where the caisson was: between the sides, over the fridge, as wide.
    const sketch = doc.features.find((f) => f.id === made.sketch)!;
    expect(sketch.type === "sketch" && sketch.frame?.origin.map(Math.round)).toEqual(cab.origin.map((v, i) => Math.round(i === 1 ? v + cab.depth - 3 : v)));
    expect(kitchenPlanIn(doc, base.id)!.runs!.A![0]).toMatchObject({ model: "space", width: 968, from: "app-fridge-surround", furnished: made.sketch });
    // The unit it was is the surround — not a base unit with two doors —, and « Remettre le meuble d'origine » puts it back, its fridge as high.
    const { heldModel, withCaissonUnfurnished } = await import("../../frontend/src/document/caisson-unit");
    expect(heldModel(doc, kitchenPlanIn(doc, base.id)!.runs!.A![0]!)).toBe("app-fridge-surround");
    const back = withCaissonUnfurnished(doc, made.sketch);
    if (typeof back === "string") throw new Error(back);
    expect(kitchenPlanIn(back.doc, base.id)!.runs!.A![0]).toMatchObject({ model: "app-fridge-surround", width: 968, fridge: 1800 });
    expect(back.doc.features.filter((f) => f.type === "cabinet").map((f) => f.name)).toEqual([cab.name]);
    const again = back.doc.features.find((f) => f.type === "appliance" && f.model === "fridge-american")!;
    expect(again.type === "appliance" && again.height).toBe(1800);
  });

  it("la hauteur de l'habillage se tape (sa cote dans « Voir », ou « Meuble choisi ») : ses côtés et son caisson suivent, aménagé ou non", async () => {
    const { withCabinetFurnished } = await import("../../frontend/src/document/cabinet-furnish");
    const { withSurroundHeight } = await import("../../frontend/src/document/caisson-unit");
    const { runDims } = await import("../../frontend/src/document/kitchen-run-dims");
    const { kitchenFromPlan } = await import("../../frontend/src/document/kitchen-plan-build");
    const { kitchenRuns, runGeometry } = await import("../../frontend/src/document/kitchen-plan-shapes");
    const { partitionOf } = await import("../../frontend/src/document/caisson-follow");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, height: 3000, runs: { A: [{ ...newItem([], "app-fridge-surround", 968), fridge: 1800 }] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const sideTop = (doc: CadDocument) => {
      const side = doc.features.find((f) => f.type === "extrude" && f.name.startsWith("Côté gauche habillage"));
      return side?.type === "extrude" ? side.distance : null;
    };
    // Its dimension, beside it, to be typed.
    const plan = kitchenPlanIn(built.doc, base.id)!;
    const run = kitchenRuns(plan).find((r) => r.id === "A")!;
    const dim = runDims(plan, run, runGeometry(plan, run), kitchenFromPlan(plan).fills.A!).find((d) => d.edit?.kind === "height");
    expect(dim).toMatchObject({ axis: "z", a: 0, b: 2300 });
    // As a cabinet: its sides 2,5 m high.
    const item = plan.runs!.A![0]!.id;
    const high = withSurroundHeight(built.doc, base.id, "A", item, 2500);
    if (typeof high === "string") throw new Error(high);
    expect(sideTop(high.doc)).toBe(2500);
    expect(withSurroundHeight(built.doc, base.id, "A", item, 1000)).toMatch(/va de 160 à 300 cm/);
    // Furnished: its sides, and its caisson made to the room over the fridge (2500 − 1800 − 30).
    const cab = built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
    const made = withCabinetFurnished(built.doc, cab.id);
    if (typeof made === "string") throw new Error(made);
    const tall = withSurroundHeight(made.doc, base.id, "A", item, 2500);
    if (typeof tall === "string") throw new Error(tall);
    expect(sideTop(tall.doc)).toBe(2500);
    const step = partitionOf(tall.doc.features.find((f) => f.id === made.sketch) as never)!.step;
    expect(step.kind === "partition" && step.input.height).toBe(670);
    expect(kitchenPlanIn(tall.doc, base.id)!.runs!.A![0]).toMatchObject({ height: 2500, furnished: made.sketch });
    // As high as the wall units: with a casquette of caissons it rises to their top, its caisson with it; without, back down.
    const { kitchenSizes } = await import("../../frontend/src/document/kitchen-plan-shapes");
    const top = kitchenSizes(plan).wallTop;
    const level = withSurroundHeight(made.doc, base.id, "A", item, top);
    if (typeof level === "string") throw new Error(level);
    const caisson = (doc: CadDocument) => partitionOf(doc.features.find((f) => f.id === made.sketch) as never)!.step;
    const capped = withKitchenBuilt(level.doc, base.id, { cap: "units", capHeight: 350 });
    if (typeof capped === "string") throw new Error(capped);
    expect(sideTop(capped.doc)).toBe(top + 350);
    expect(caisson(capped.doc).input.height).toBe(top + 350 - 1800 - 30);
    const bare = withKitchenBuilt(capped.doc, base.id, { cap: undefined });
    if (typeof bare === "string") throw new Error(bare);
    expect([sideTop(bare.doc), caisson(bare.doc).input.height]).toEqual([top, top - 1800 - 30]);
  });

  it("une colonne aménagée monte avec les caissons de casquette, et redescend sans eux", async () => {
    const { withCabinetFurnished } = await import("../../frontend/src/document/cabinet-furnish");
    const { caissonSizes } = await import("../../frontend/src/document/caisson-unit");
    const { kitchenSizes } = await import("../../frontend/src/document/kitchen-plan-shapes");
    const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, height: 3000, runs: { A: [newItem([], "app-oven-column", 600)] }, made: {} });
    const built = withKitchenBuilt(base.doc, base.id, {});
    if (typeof built === "string") throw new Error(built);
    const made = withCabinetFurnished(built.doc, built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!.id);
    if (typeof made === "string") throw new Error(made);
    const top = kitchenSizes(KITCHEN_PLAN).wallTop;
    expect(caissonSizes(made.doc, made.sketch)!.height).toBe(top);
    const capped = withKitchenBuilt(made.doc, base.id, { cap: "units", capHeight: 350 });
    if (typeof capped === "string") throw new Error(capped);
    expect(caissonSizes(capped.doc, made.sketch)!.height).toBe(top + 350);
    const bare = withKitchenBuilt(capped.doc, base.id, { cap: undefined });
    if (typeof bare === "string") throw new Error(bare);
    expect(caissonSizes(bare.doc, made.sketch)!.height).toBe(top);
  });

  it("la hauteur du réfrigérateur se règle : le caisson du dessus prend le reste, jamais moins de 20 cm", () => {
    const build = (fridge: number) => {
      const base = withKitchenPlan({ ...createReferencePlate(), features: [] } as CadDocument, { ...KITCHEN_PLAN, model: "I", lengthA: 3600, rest: { A: "end" }, runs: { A: [{ ...newItem([], "app-fridge-surround", 968), fridge }] }, made: {} });
      const built = withKitchenBuilt(base.doc, base.id, {});
      if (typeof built === "string") throw new Error(built);
      const cab = built.doc.features.find((f): f is CabinetFeature => f.type === "cabinet")!;
      const f = built.doc.features.find((x) => x.type === "appliance" && x.model === "fridge-american")!;
      return [cab.height, cab.origin[2], f.type === "appliance" ? f.height : 0];
    };
    expect(build(1780)).toEqual([490, 1810, 1780]);
    expect(build(2200)).toEqual([200, 2100, 2070]);
    expect(surroundFridge(KITCHEN_PLAN, newItem([], "app-fridge-surround", 968))).toBe(1870);
    // Made higher: the fridge stays as it is, the caisson on top grows.
    expect(surroundFridge(KITCHEN_PLAN, { ...newItem([], "app-fridge-surround", 968), height: 2700 })).toBe(1870);
  });
});
