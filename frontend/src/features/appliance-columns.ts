/**
 * Les colonnes d'appareils de la cuisine (docs/reports/Fours et micro ondes en colonne.md) : chacune empile des appareils
 * de la bibliothèque (four 60, four compact 45, micro-ondes 38, tiroir chauffant 14), chacun à sa cote depuis le sol,
 * dans une colonne de 600. Les façades remplissent ce qui reste : en bas une porte (ou des tiroirs), entre deux appareils
 * éloignés une porte, en haut une porte qui s'ouvre comme on l'a choisi (relevable comprise). Le micro-ondes reste entre
 * 850 et 1372 mm du sol quand la colonne le permet ; les hauteurs sont des repères de cuisiniste, pas des cotes de
 * fabricant. Pur.
 */
import { applianceDef } from "./appliance-library";
import type { KitchenUnit } from "./kitchen-layout";

/** An appliance of the library in a column: its model, which of its sizes, and its bottom from the floor (mm). */
export interface ColumnSlot {
  appliance: string;
  size?: number;
  bottom: number;
}

export interface ApplianceColumn {
  model: string;
  name: string;
  stack: ColumnSlot[];
  /** Drawers under the lowest appliance instead of a door: how many. */
  under?: number;
}

const OVEN = "oven-pyro";
const COMPACT = "oven-compact";
const MICRO = "microwave-builtin";
const WARMER = "drawer-warming";

/** Every column of appliances, the plain oven column first (its oven at 90 cm, as built so far). */
export const APPLIANCE_COLUMNS: ApplianceColumn[] = [
  { model: "app-oven-column", name: "Colonne four", stack: [{ appliance: OVEN, bottom: 900 }] },
  { model: "app-oven-column-low", name: "Colonne four basse", stack: [{ appliance: OVEN, bottom: 700 }] },
  { model: "app-oven-column-high", name: "Colonne four haute", stack: [{ appliance: OVEN, bottom: 1050 }] },
  // The oven low, so that the microwave over it stays under 1372.
  { model: "app-oven-microwave-column", name: "Colonne four et micro-ondes", stack: [{ appliance: OVEN, bottom: 720 }, { appliance: MICRO, bottom: 1328 }] },
  { model: "app-compact-microwave-column", name: "Colonne four compact et micro-ondes", stack: [{ appliance: COMPACT, bottom: 900 }, { appliance: MICRO, bottom: 1368 }] },
  // In one niche of 590, no shelf between: the drawer under the compact oven (or a coffee machine).
  { model: "app-compact-warmer-column", name: "Colonne four compact et tiroir chauffant", stack: [{ appliance: WARMER, bottom: 900 }, { appliance: COMPACT, bottom: 1040 }] },
  { model: "app-oven-warmer-column", name: "Colonne four et tiroir chauffant", stack: [{ appliance: WARMER, bottom: 742 }, { appliance: OVEN, bottom: 900 }] },
  { model: "app-oven-compact-column", name: "Colonne four et four compact", stack: [{ appliance: OVEN, bottom: 720 }, { appliance: COMPACT, bottom: 1328 }] },
  { model: "app-microwave-column", name: "Colonne micro-ondes", stack: [{ appliance: MICRO, bottom: 1000 }], under: 3 },
  // Under 850: within reach, but some makers ask for 85 cm under a microwave (their notice decides).
  { model: "app-microwave-oven-column", name: "Colonne micro-ondes sous four", stack: [{ appliance: MICRO, bottom: 470 }, { appliance: OVEN, bottom: 868 }], under: 1 },
];

export const columnOf = (model: string): ApplianceColumn | undefined => APPLIANCE_COLUMNS.find((c) => c.model === model);

/** Each appliance of a column with its name, its size (width, height, depth) and its bottom, from the lowest. */
export function columnSlots(column: ApplianceColumn): { appliance: string; name: string; bottom: number; size: [number, number, number] }[] {
  return column.stack
    .map((s) => ({ appliance: s.appliance, name: applianceDef(s.appliance)?.name ?? s.appliance, bottom: s.bottom, size: (applianceDef(s.appliance)?.sizes[s.size ?? 0] ?? [595, 595, 548]) as [number, number, number] }))
    .sort((a, b) => a.bottom - b.bottom);
}

/** A front of a column, from and to up it (mm from the floor): a door, or drawers (their shares, from the top). */
export interface ColumnFront {
  rise: [number, number];
  drawers?: number;
  shares?: number[];
}

/**
 * What goes under a column's lowest appliance, as chosen: a door, or a drawer over two pan drawers (« tiroir et
 * casseroliers », 1 : 2 : 2) — missing, its model's (a door, or its drawers). The drawers only where there is room.
 */
export type ColumnUnder = "door" | "drawers";
/** Room a drawer and two pan drawers need under the appliances (mm). */
export const UNDER_DRAWERS = 450;
const PANS = [1, 2, 2];
/** A column item's choice under its appliances, kept as its fronts' layout: « drawers », « door », or its model's. */
export const underOf = (layout: string | undefined): ColumnUnder | undefined => (layout === "drawers" || layout === "door" ? layout : undefined);

/** Less than this between two appliances (a shelf, a gap): no front there. */
const LEAST = 100;

/**
 * The fronts round a column's appliances, `plinth` and `height` its own: under the lowest (drawers when it has them),
 * between two far enough apart, over the highest — 3 mm from each appliance, 1.5 from the column's ends. The top one
 * last: it opens as chosen.
 */
export function columnFronts(column: ApplianceColumn, plinth: number, height: number, under?: ColumnUnder): ColumnFront[] {
  const slots = columnSlots(column);
  const edges = [plinth - 1.5, ...slots.flatMap((s) => [s.bottom, s.bottom + s.size[1]]), height + 1.5];
  const fronts: ColumnFront[] = [];
  for (let i = 0; i < edges.length; i += 2) {
    const rise: [number, number] = [edges[i]! + 3, edges[i + 1]! - 3];
    if (rise[1] - rise[0] < LEAST) continue;
    const low = i === 0 && slots.length > 0;
    const pans = low && under === "drawers" && rise[1] - rise[0] >= UNDER_DRAWERS;
    fronts.push({ rise, ...(pans ? { drawers: 3, shares: PANS } : low && under !== "door" && column.under ? { drawers: column.under } : {}) });
  }
  return fronts;
}

/** A column's fronts on its cabinet: the top one opening as chosen (a side, lift-up), the others on a side (`side`'s, left otherwise). */
export function columnUnit(column: ApplianceColumn, plinth: number, height: number, side?: KitchenUnit["side"], below?: ColumnUnder): Pick<KitchenUnit, "layout" | "rise" | "drawers" | "more" | "vent"> {
  const fronts = columnFronts(column, plinth, height, below);
  const top = fronts.at(-1);
  // Its back open from the lowest appliance to the top of the highest: the air rises behind them (35 mm at least).
  const slots = columnSlots(column);
  const vent: [number, number] | undefined = slots.length ? [slots[0]!.bottom, Math.max(...slots.map((s) => s.bottom + s.size[1]))] : undefined;
  if (!top) return { layout: "none", ...(vent ? { vent } : {}) };
  const under = side === "right" ? ("right" as const) : ("left" as const);
  const drawers = (f: ColumnFront) => (f.drawers ? { layout: "drawers" as const, drawers: f.drawers, ...(f.shares ? { drawerShares: f.shares } : {}) } : {});
  return { layout: "door", rise: top.rise, ...drawers(top), more: fronts.slice(0, -1).map((f) => ({ side: under, rise: f.rise, ...drawers(f) })), ...(vent ? { vent } : {}) };
}

/**
 * A wall unit's microwave: the shallow model (38 cm high, 31,8 deep), on the unit's bottom board, its front `front` over
 * the unit's bottom; a lift-up door over it from `door`; its bottom over `reach` from the floor is out of easy reach (mm).
 */
export const WALL_MICRO = { front: 4, height: 382, depth: 318, door: 389, board: 18, reach: 1372 };

/** A wall unit's microwave, `z` the unit's bottom from the floor and `height` its own: where it goes, the door over it, and a note when it is too high to reach. */
export function wallMicrowave(z: number, height: number, side: KitchenUnit["side"] | undefined, name: string): { fronts: Pick<KitchenUnit, "layout" | "side" | "rise">; at: [number, number]; note: string | null } {
  const top = height - 1.5;
  const fronts = top - WALL_MICRO.door >= LEAST ? { layout: "door" as const, side: side ?? ("top" as const), rise: [WALL_MICRO.door, top] as [number, number] } : { layout: "none" as const };
  const bottom = z + WALL_MICRO.board;
  const note = bottom > WALL_MICRO.reach ? `${name} : le micro-ondes a son bas à ${String(bottom / 10).replace(".", ",")} cm du sol, plus haut que les 137 cm conseillés ; une colonne micro-ondes le met à portée.` : null;
  return { fronts, at: [z + WALL_MICRO.front, z + WALL_MICRO.front + WALL_MICRO.height], note };
}

/** A column's shelf under an appliance: 18 mm, stopped this far from the column's back (its back panel's 3 mm and 40 mm of air) — the notch behind it the air rises through (mm). */
export const SHELF_VENT = 43;

/**
 * The shelves a column's appliances stand on (from and to up it, mm from the floor): one under each, but where it sits
 * on the one below (a compact oven on its warming drawer) or on the column's bottom board.
 */
export function columnShelves(column: ApplianceColumn, plinth: number): [number, number][] {
  const slots = columnSlots(column);
  return slots
    // (An oven's front frame comes over the shelf of the niche above it, as in its notice: 590 of niche for 595 of front.)
    .filter((s, i) => s.bottom - 18 >= plinth + 18 && !(i > 0 && Math.abs(s.bottom - (slots[i - 1]!.bottom + slots[i - 1]!.size[1])) < 1))
    .map((s): [number, number] => [s.bottom - 18, s.bottom]);
}
