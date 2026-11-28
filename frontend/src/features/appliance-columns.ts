/**
 * Les colonnes d'appareils de la cuisine (docs/reports/Fours et micro ondes en colonne.md et « Portes des colonnes four
 * micro ondes.md ») : chacune empile des appareils de la bibliothèque (four 60, four compact 45, micro-ondes 38, tiroir
 * chauffant 14) dans une colonne de 600, l'un d'eux posé sur une des trois lignes que donnent les meubles bas — basse
 * (au joint sous le tiroir du haut des bas), milieu (sur les façades des bas), haute (un tiroir au-dessus) —, 5 mm
 * au-dessus d'elle. Les autres se posent dessus et dessous, chacun dans sa niche sur sa tablette. Le bloc du bas reprend
 * les façades d'un meuble bas, aux mêmes joints : une porte, un tiroir et une porte, ou un tiroir et deux casseroliers.
 * Rien entre deux appareils ; au-dessus, une porte qui s'ouvre comme on l'a choisi, relevable seulement de 18 à 60 cm de
 * haut. 5 mm d'air entre un appareil et une façade, comme les notices le demandent. Pur.
 */
import { applianceDef } from "./appliance-library";
import { drawerHeights } from "./fronts-parts";
import type { KitchenUnit } from "./kitchen-layout";

/** An appliance of the library in a column: its model, which of its sizes, and whether the next one stands right on it (a compact oven on its warming drawer, in one niche). */
export interface ColumnSlot {
  appliance: string;
  size?: number;
  on?: boolean;
}

export interface ApplianceColumn {
  model: string;
  name: string;
  /** From the lowest. */
  stack: ColumnSlot[];
  /** The line the `anchor`-th appliance stands on (the first one's when missing). */
  line: "low" | "mid" | "high";
  anchor?: number;
  /** What goes under its appliances when nothing is chosen (a door otherwise). */
  under?: ColumnUnder;
}

const OVEN = "oven-pyro";
const COMPACT = "oven-compact";
const MICRO = "microwave-builtin";
const WARMER = "drawer-warming";

/** Every column of appliances, the plain oven column first. */
export const APPLIANCE_COLUMNS: ApplianceColumn[] = [
  { model: "app-oven-column", name: "Colonne four", stack: [{ appliance: OVEN }], line: "mid" },
  { model: "app-oven-column-low", name: "Colonne four basse", stack: [{ appliance: OVEN }], line: "low" },
  { model: "app-oven-column-high", name: "Colonne four haute", stack: [{ appliance: OVEN }], line: "high" },
  // The oven low, so that the microwave over it stays under 1372.
  { model: "app-oven-microwave-column", name: "Colonne four et micro-ondes", stack: [{ appliance: OVEN }, { appliance: MICRO }], line: "low" },
  { model: "app-compact-microwave-column", name: "Colonne four compact et micro-ondes", stack: [{ appliance: COMPACT }, { appliance: MICRO }], line: "mid" },
  // In one niche of 590, no shelf between: the drawer under the compact oven (or a coffee machine).
  { model: "app-compact-warmer-column", name: "Colonne four compact et tiroir chauffant", stack: [{ appliance: WARMER, on: true }, { appliance: COMPACT }], line: "mid" },
  { model: "app-oven-warmer-column", name: "Colonne four et tiroir chauffant", stack: [{ appliance: WARMER }, { appliance: OVEN }], line: "low" },
  { model: "app-oven-compact-column", name: "Colonne four et four compact", stack: [{ appliance: OVEN }, { appliance: COMPACT }], line: "low" },
  { model: "app-microwave-column", name: "Colonne micro-ondes", stack: [{ appliance: MICRO }], line: "high", under: "drawers" },
  // The oven on the base units' line, the microwave under it: under 850, as some notices forbid (theirs decides).
  { model: "app-microwave-oven-column", name: "Colonne micro-ondes sous four", stack: [{ appliance: MICRO }, { appliance: OVEN }], line: "mid", anchor: 1, under: "drawers" },
];

export const columnOf = (model: string): ApplianceColumn | undefined => APPLIANCE_COLUMNS.find((c) => c.model === model);

/** The niche each appliance takes in a column (mm): its front comes 5 mm over the shelf above it. */
const NICHE: Record<string, number> = { [OVEN]: 590, [COMPACT]: 450, [MICRO]: 380, [WARMER]: 140 };
/** A shelf's thickness, and the air between an appliance and a front (Bosch, Siemens: 5 mm at least). */
const BOARD = 18;
const AIR = 5;
/** Between two fronts. */
const GAP = 3;
const PANS = [1, 2, 2];

/** The plinth and the top of the base units' carcass a column stands beside (mm): the plan's, or the catalogue's. */
export interface ColumnBase {
  plinth: number;
  base: number;
}
const BASE: ColumnBase = { plinth: 150, base: 870 };

/** The base units' fronts beside the column: from and to (1,5 mm from the carcass's ends) and the joint under their top drawer (a drawer over two pan drawers, 1 : 2 : 2). */
function baseFronts({ plinth, base }: ColumnBase): { from: number; to: number; joint: number; drawer: number } {
  const [from, to] = [plinth + 1.5, base - 1.5];
  const drawer = drawerHeights(to - from, 3, GAP, PANS)[0]!;
  return { from, to, joint: to - drawer - GAP, drawer };
}

/** The three lines an appliance stands on, 5 mm over the front under it (mm from the floor). */
export function columnLines(at: ColumnBase = BASE): Record<ApplianceColumn["line"], number> {
  const b = baseFronts(at);
  return { low: b.joint + AIR, mid: b.to + AIR, high: b.to + GAP + b.drawer + AIR };
}

/** Each appliance of a column with its name, its size (width, height, depth) and its bottom, from the lowest. */
export function columnSlots(column: ApplianceColumn, at: ColumnBase = BASE): { appliance: string; name: string; bottom: number; size: [number, number, number]; on: boolean }[] {
  const k = column.anchor ?? 0;
  const bottoms: number[] = [];
  bottoms[k] = columnLines(at)[column.line];
  // Up from it: each over the niche of the one below and its shelf (none on a drawer it stands on); down, the same.
  for (let i = k + 1; i < column.stack.length; i++) bottoms[i] = bottoms[i - 1]! + NICHE[column.stack[i - 1]!.appliance]! + (column.stack[i - 1]!.on ? 0 : BOARD);
  for (let i = k - 1; i >= 0; i--) bottoms[i] = bottoms[i + 1]! - NICHE[column.stack[i]!.appliance]! - (column.stack[i]!.on ? 0 : BOARD);
  return column.stack.map((s, i) => ({ appliance: s.appliance, name: applianceDef(s.appliance)?.name ?? s.appliance, bottom: Math.round(bottoms[i]! * 10) / 10, size: (applianceDef(s.appliance)?.sizes[s.size ?? 0] ?? [595, 595, 548]) as [number, number, number], on: !!s.on }));
}

/** A front of a column, from and to up it (mm from the floor): a door, or drawers (their shares, from the top). */
export interface ColumnFront {
  rise: [number, number];
  drawers?: number;
  shares?: number[];
}

/**
 * What goes under a column's lowest appliance, as chosen: a door, a drawer over a door, or drawers (a drawer over two pan
 * drawers on a base unit's whole front, two pan drawers under its top drawer, one drawer elsewhere).
 */
export type ColumnUnder = "door" | "drawer-door" | "drawers";
/** A column item's choice under its appliances, kept as its fronts' layout (« door », « drawers », « doors » for a drawer over a door), or its model's. */
export const underOf = (layout: string | undefined): ColumnUnder | undefined => (layout === "door" || layout === "drawers" ? layout : layout === "doors" ? "drawer-door" : undefined);
export const layoutOfUnder = (under: ColumnUnder): "door" | "drawers" | "doors" => (under === "drawer-door" ? "doors" : under);

/** What can go under a column's appliances: the choices its block allows, and what it is (a base unit's whole front, the same less its top drawer, or another height). */
export function underChoices(column: ApplianceColumn, at: ColumnBase = BASE): { block: "whole" | "less" | "other"; choices: ColumnUnder[] } {
  const b = baseFronts(at);
  const top = columnSlots(column, at)[0]!.bottom - AIR;
  const block = top >= b.to - 1 ? "whole" : Math.abs(top - b.joint) < 1 ? "less" : "other";
  return { block, choices: block === "whole" ? ["door", "drawer-door", "drawers"] : ["door", "drawers"] };
}

/** Less than this over the highest appliance: no front there. */
const LEAST = 100;
/** A lift-up door's or a flap's height, as their fittings take them (Blum HK-S: 180 to 600 mm). */
export const LIFT: [number, number] = [180, 600];

/**
 * The fronts round a column's appliances, `height` its own: under the lowest, the base units' fronts at their joints
 * (and a drawer over them under a high appliance); nothing between two appliances; over the highest, one door — 5 mm
 * from each appliance, 1,5 from the column's ends. The top one last: it opens as chosen.
 */
export function columnFronts(column: ApplianceColumn, height: number, under?: ColumnUnder, at: ColumnBase = BASE): ColumnFront[] {
  const slots = columnSlots(column, at);
  const b = baseFronts(at);
  const choice = under ?? column.under ?? "door";
  const top = slots[0]!.bottom - AIR;
  const fronts: ColumnFront[] = [];
  const { block } = underChoices(column, at);
  if (block === "whole") {
    if (choice === "drawers") fronts.push({ rise: [b.from, b.to], drawers: 3, shares: PANS });
    else if (choice === "drawer-door") fronts.push({ rise: [b.from, b.joint] }, { rise: [b.joint + GAP, b.to], drawers: 1 });
    else fronts.push({ rise: [b.from, b.to] });
    // Over the base units' line, under a high appliance: one drawer more.
    if (top - b.to > GAP + 1) fronts.push({ rise: [b.to + GAP, top], drawers: 1 });
  } else if (top - b.from >= LEAST) fronts.push({ rise: [b.from, top], ...(choice !== "door" ? { drawers: block === "less" ? 2 : 1 } : {}) });
  const high = Math.max(...slots.map((s) => s.bottom + s.size[1])) + AIR;
  if (height - 1.5 - high >= LEAST) fronts.push({ rise: [high, height - 1.5] });
  return fronts;
}

/** Whether a top front this high may lift up, or drop as a flap (its fittings' range). */
export const lifts = ([a, b]: [number, number]): boolean => b - a >= LIFT[0] && b - a <= LIFT[1];

/** A column's fronts on its cabinet: the top one opening as chosen (lift-up or a flap only within LIFT), the others on a side (`side`'s, left otherwise). */
export function columnUnit(column: ApplianceColumn, height: number, side?: KitchenUnit["side"], below?: ColumnUnder, at: ColumnBase = BASE): Pick<KitchenUnit, "layout" | "side" | "rise" | "drawers" | "more" | "vent"> {
  const fronts = columnFronts(column, height, below, at);
  const top = fronts.at(-1);
  // Its back open from the lowest appliance to the top of the highest: the air rises behind them (35 mm at least).
  const slots = columnSlots(column, at);
  const vent: [number, number] = [slots[0]!.bottom, Math.max(...slots.map((s) => s.bottom + s.size[1]))];
  if (!top) return { layout: "none", vent };
  const opens = side === "top" || side === "bottom" ? (lifts(top.rise) ? side : ("left" as const)) : side;
  const under = side === "right" ? ("right" as const) : ("left" as const);
  const drawers = (f: ColumnFront) => (f.drawers ? { layout: "drawers" as const, drawers: f.drawers, ...(f.shares ? { drawerShares: f.shares } : {}) } : {});
  return { layout: "door", ...(opens ? { side: opens } : {}), rise: top.rise, ...drawers(top), more: fronts.slice(0, -1).map((f) => ({ side: under, rise: f.rise, ...drawers(f) })), vent };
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
 * The shelves a column's appliances stand on (from and to up it, mm from the floor): one under each, but where it stands
 * on the one below (a compact oven on its warming drawer) or on the column's bottom board.
 */
export function columnShelves(column: ApplianceColumn, at: ColumnBase = BASE): [number, number][] {
  const slots = columnSlots(column, at);
  return slots.filter((s, i) => s.bottom - BOARD >= at.plinth + BOARD && !(i > 0 && slots[i - 1]!.on)).map((s): [number, number] => [s.bottom - BOARD, s.bottom]);
}
