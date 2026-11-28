/**
 * Les angles d'un plan de cuisine, comme un cuisiniste les propose, choisis angle par angle :
 * - l'angle mort, fermé par deux fileurs : la place de l'angle est perdue ;
 * - le meuble d'angle à étagère, sur le linéaire qui passe : un panneau devant l'angle et une porte de 45 cm, à 10 cm
 *   du mur de l'angle (pris sur sa partie fixe : 62 cm de fixe deviennent 52) ;
 * - le meuble d'angle LeMans : le même caisson, ses deux plateaux pivotent et sortent, tout l'angle sert ;
 * - le meuble d'angle en L, 90 × 90 : un caisson sur chaque mur, une porte pliante qui ouvre l'angle en grand ;
 * - le caisson d'angle en L : un seul caisson, ses planches en L (document/kitchen-shaped.ts), la même porte pliante.
 * La porte du meuble d'angle et les côtés du L se règlent, angle par angle. En haut, dans la rangée des meubles hauts :
 * rien, un haut d'angle à porte (un panneau devant l'angle, une porte de 30 cm) ou un haut d'angle en L (60 × 60), réglables
 * de même.
 * Pour chaque bout de linéaire dans un angle : son caisson, ses façades (fileur, panneau, porte) et les plateaux, le long
 * du linéaire depuis sa gauche, que la cuisine 3D (kitchen-plan-build.ts) et la bande de face (app/kitchen-run-strip.ts)
 * dessinent. Pur.
 */
import { CORNER_WALL_GAP, FRONT, cornerDoor, cornerKind, isDoorCorner, isLCorner, jointOf, kitchenSizes, lArm, wallArm, wallCorner, wallCornerDoor, wallCornerKind, type CornerKind, type Joint, type KitchenRun, type WallCornerKind } from "./kitchen-plan-shapes";
import type { CornerDoorLook, KitchenFloorPlan } from "./types";

export const CORNER_KINDS: Record<CornerKind, { label: string; summary: string }> = {
  dead: { label: "Angle mort", summary: "Fermé par deux fileurs. Le moins cher ; la place de l'angle est perdue." },
  unit: { label: "Meuble d'angle à étagère", summary: "Une porte (45 cm d'origine) et une étagère ; le fond de l'angle se range de loin." },
  lemans: { label: "Meuble d'angle LeMans", summary: "Une porte (45 cm d'origine), deux plateaux qui pivotent et sortent : tout l'angle sert." },
  magic: { label: "Meuble d'angle Magic Corner", summary: "Une porte (45 cm d'origine) ; à l'ouverture, deux paniers sortent et ceux du fond viennent devant : tout l'angle sert." },
  l: { label: "Meuble d'angle en L", summary: "Un caisson sur chaque mur (90 cm d'origine), porte pliante : l'angle s'ouvre en grand." },
  lcase: { label: "Caisson d'angle en L", summary: "Un seul caisson en L sur les deux murs (90 cm d'origine) : dessous, étagères et dessus en L, cloison au coin au choix, un fond contre chaque mur, un côté au bout de chaque bras jusqu'au sol, porte pliante comme le meuble en L, ouverte à plat (180°)." },
  diagonal: { label: "Meuble d'angle en biais", summary: "Sur les deux murs (90 cm d'origine), une porte à 45° : un pentagone, une étagère, l'angle se range de face." },
  carousel: { label: "Meuble d'angle carrousel", summary: "En L (90 cm d'origine), porte pliante ; deux plateaux tournants (trois quarts de cercle) : on fait tourner l'angle." },
};

export const WALL_CORNER_KINDS: Record<WallCornerKind, { label: string; summary: string }> = {
  none: { label: "Rien en haut", summary: "Les meubles hauts s'arrêtent avant l'angle." },
  unit: { label: "Haut d'angle à porte", summary: "Un panneau devant l'angle et une porte (30 cm d'origine), sur le mur qui passe." },
  l: { label: "Haut d'angle en L", summary: "Un caisson sur chaque mur (60 cm d'origine), porte pliante." },
  lcase: { label: "Caisson haut d'angle en L", summary: "Un seul caisson en L sur les deux murs (60 cm d'origine), comme le caisson d'angle en L du bas : dessous, étagères et dessus en L, un fond contre chaque mur, un côté au bout de chaque bras, porte pliante ouverte à plat (180°)." },
};

/** A corner's settings, as the plan keeps them. */
/** What a run's editor sets beside its units: the corners, and whether the run keeps its worktop. */
export type CornerSetting = Pick<KitchenFloorPlan, "corners" | "wallCorners" | "cornerSizes" | "noWorktop" | "noKick" | "kickSetback" | "kickLook" | "modelDepths">;
/** How far a run's plinth may be set back from its fronts, and by how much at a time (mm); 6 cm unless chosen. */
export const KICK_BACK = { max: 150, step: 10, default: 60 };
/**
 * How deep the sides of a caisson in L are notched at the end of each arm, from its front, for the corner's plinth of
 * that run (this run's, the one beside's; 0: no plinth), as a cabinet's (document/kick-notches.ts).
 */
export function cornerNotches(p: KitchenFloorPlan, run: KitchenRun, side: Joint): [number, number] {
  const depth = (id: string) => (kickOf(p, id).on ? kickOf(p, id).back + 16 - FRONT : 0);
  return [depth(run.id), depth(run.zone.id === "A" ? (side === "left" ? "B" : "C") : "A")];
}
/** A run's plinth: built or taken away, and how far back from the fronts. */
export const kickOf = (p: KitchenFloorPlan, run: string): { on: boolean; back: number } => ({ on: p.kick !== false && !p.noKick?.[run], back: Math.max(0, Math.min(KICK_BACK.max, p.kickSetback?.[run] ?? KICK_BACK.default)) });
export interface CornerChange {
  kind?: CornerKind;
  wall?: WallCornerKind;
  door?: number;
  arm?: number;
  wallDoor?: number;
  wallArm?: number;
  /** The shelves of its corner unit, low and up (« Meuble choisi » of the run's editor). */
  shelves?: number;
  wallShelves?: number;
  /** A caisson in L's divider at its corner, between its arms. */
  divider?: boolean;
  /** Its door's look and side, low and up, as set in Façades (kitchen-sync.ts). */
  look?: CornerDoorLook;
  wallLook?: CornerDoorLook;
}

/** How many shelves a corner unit may have, low or up. */
export const CORNER_SHELVES = 4;
/** The corner units whose shelves one chooses: not those whose trays or baskets fill them, nor the one cut at 45°. */
export const shelvedCorner = (kind: CornerKind | WallCornerKind): boolean => kind === "unit" || kind === "l" || kind === "lcase";

/** The corner settings with this corner changed. */
export function withCorner(p: CornerSetting, joint: Joint, c: CornerChange): CornerSetting {
  const sizes = { ...p.cornerSizes?.[joint], ...(c.door !== undefined ? { door: c.door } : {}), ...(c.arm !== undefined ? { arm: c.arm } : {}), ...(c.wallDoor !== undefined ? { wallDoor: c.wallDoor } : {}), ...(c.wallArm !== undefined ? { wallArm: c.wallArm } : {}), ...(c.shelves !== undefined ? { shelves: c.shelves } : {}), ...(c.wallShelves !== undefined ? { wallShelves: c.wallShelves } : {}), ...(c.divider !== undefined ? { divider: c.divider } : {}), ...(c.look ? { look: c.look } : {}), ...(c.wallLook ? { wallLook: c.wallLook } : {}) };
  return {
    corners: { ...p.corners, ...(c.kind ? { [joint]: c.kind } : {}) },
    wallCorners: { ...p.wallCorners, ...(c.wall ? { [joint]: c.wall } : {}) },
    cornerSizes: { ...p.cornerSizes, [joint]: sizes },
  };
}

/** What each size of a corner may be (mm). */
export function cornerLimits(p: KitchenFloorPlan): Record<"door" | "arm" | "wallDoor" | "wallArm", [number, number]> {
  const s = kitchenSizes(p);
  return { door: [300, 600], arm: [s.cabinet + 150, 1200], wallDoor: [250, 600], wallArm: [p.wallDepth + 150, 1000] };
}

export interface CornerFront {
  kind: "filler" | "blind" | "door";
  name: string;
  from: number;
  to: number;
}

/**
 * What an end of a run in a corner has: its cabinet (none: a dead corner), its fronts, and the fittings bought for it
 * (`trays`, along the run, low then half way up in turn, `across` from the wall: a LeMans's trays, a carousel's, a
 * Magic Corner's baskets).
 */
export interface CornerSide {
  kind: CornerKind | WallCornerKind;
  name: string;
  cabinet: [number, number] | null;
  shelves: number;
  fronts: CornerFront[];
  trays: [number, number][];
  /** How far the trays reach from the wall, across the run (missing: the whole depth). */
  across?: [number, number];
  /** A caisson in L's divider at its corner, between its arms (CornerChange.divider). */
  divider?: boolean;
  /** A corner unit's whole span along the run, under the worktop: its cabinet's, or a caisson in L's (no cabinet of its own). */
  span?: [number, number];
  /** The space left empty between a corner unit and the corner's wall (CORNER_WALL_GAP). */
  gap?: [number, number];
}

/** The corner at this end of the run, or null at a free end; a corner unit `off` the wall, a wall filler between. */
export function cornerSide(p: KitchenFloorPlan, run: KitchenRun, side: Joint, off = 0): CornerSide | null {
  const end = run[side];
  if (end === "free") return null;
  const s = kitchenSizes(p);
  const [D, c, L] = [s.cabinet, s.corner, run.length];
  const joint = jointOf(run, side);
  const kind = cornerKind(p, joint);
  const door = cornerDoor(p, joint);
  /** From the corner's wall into the run, mirrored at its right end. */
  const span = (a: number, b: number): [number, number] => (side === "left" ? [a, b] : [L - b, L - a]);
  const tag = `${run.id}${side === "right" ? " (droite)" : ""}`;
  const front = (k: CornerFront["kind"], name: string, a: number, b: number): CornerFront => {
    const [from, to] = span(a, b);
    return { kind: k, name: `${name} ${tag}`, from, to };
  };
  const out: CornerSide = { kind, name: `${CORNER_KINDS[kind].label} ${tag}`, cabinet: null, shelves: 0, fronts: [], trays: [] };
  // Cut at 45°: not a box, built board by board on the run that passes (document/kitchen-shaped.ts).
  if (kind === "diagonal") out.name = `Meuble d'angle en biais ${tag}`;
  else if (kind === "lcase") {
    // One caisson in L, boards made by document/kitchen-shaped.ts; on each run, its leaf of the folding door, as the L's.
    const arm = lArm(p, joint);
    out.span = span(end === "pass" ? 0 : D, arm);
    out.shelves = 1;
    if (p.cornerSizes?.[joint]?.divider) out.divider = true;
    out.fronts.push(front("door", "Porte pliante", D + FRONT + 1.5, arm - 1.5));
  } else if (isLCorner(kind)) {
    const arm = lArm(p, joint);
    out.cabinet = span(end === "pass" ? 0 : D, arm);
    out.name = `${kind === "carousel" ? "Meuble d'angle carrousel" : "Meuble d'angle en L"} ${tag}`;
    out.shelves = kind === "carousel" ? 0 : 1;
    out.fronts.push(front("door", "Porte pliante", D + FRONT + 1.5, arm - 1.5));
    // The carousel's two trays, in the corner square, held by the run that passes (its cabinet takes the corner).
    if (kind === "carousel" && end === "pass") {
      const tray = span(40, arm - 40);
      out.trays.push(tray, tray);
      out.across = [40, Math.min(D, arm) - 40];
    }
  } else if (end === "pass" && isDoorCorner(kind)) {
    const o = off >= 1 ? off : 0;
    // Off the corner's wall by CORNER_WALL_GAP, its fixed part that much shorter: the door stays where it was.
    const g = CORNER_WALL_GAP;
    if (o) out.fronts.push(front("filler", "Fileur mural", 0, o));
    out.cabinet = span(o + g, o + c + door);
    out.gap = span(o, o + g);
    out.name = `${kind === "lemans" ? "Meuble d'angle LeMans" : kind === "magic" ? "Meuble d'angle Magic Corner" : "Meuble d'angle"} ${tag}`;
    out.shelves = kind === "unit" ? 1 : 0;
    out.fronts.push(front("blind", "Panneau d'angle", o + g, o + c), front("door", "Porte d'angle", o + c + 1.5, o + c + door - 1.5));
    if (kind === "lemans") out.trays.push(span(o + c - 300, o + c + door - 30), span(o + c - 300, o + c + door - 30));
    // Magic Corner: two baskets behind the door, two more in the blind part, at the back.
    if (kind === "magic") out.trays.push(span(o + c + 20, o + c + door - 30), span(o + c + 20, o + c + door - 30), span(o + g + 40, o + c - 20), span(o + g + 40, o + c - 20));
  } else {
    out.fronts.push(front("filler", "Fileur d'angle", end === "pass" ? D : D + FRONT, c));
  }
  const own = p.cornerSizes?.[joint]?.shelves;
  if ((out.cabinet || out.span) && shelvedCorner(kind) && own !== undefined) out.shelves = Math.max(0, Math.min(CORNER_SHELVES, own));
  return out.cabinet ? { ...out, span: out.cabinet } : out;
}

/** The corner at this end of the run up in the wall row, or null: nothing there, a free end, no wall behind. */
export function wallCornerSide(p: KitchenFloorPlan, run: KitchenRun, side: Joint): CornerSide | null {
  const end = run[side];
  if (end === "free" || !run.wall) return null;
  const joint = jointOf(run, side);
  const kind = wallCornerKind(p, joint);
  if (kind === "none") return null;
  const [W, wc, L] = [p.wallDepth, wallCorner(p), run.length];
  const span = (a: number, b: number): [number, number] => (side === "left" ? [a, b] : [L - b, L - a]);
  const tag = `${run.id}${side === "right" ? " (droite)" : ""}`;
  const front = (k: CornerFront["kind"], name: string, a: number, b: number): CornerFront => {
    const [from, to] = span(a, b);
    return { kind: k, name: `${name} ${tag}`, from, to };
  };
  const out: CornerSide = { kind, name: `${WALL_CORNER_KINDS[kind].label} ${tag}`, cabinet: null, shelves: 2, fronts: [], trays: [] };
  if (kind === "lcase") {
    // One caisson in L, as the low one (document/kitchen-shaped.ts): its boards made by the run that passes.
    const arm = wallArm(p, joint);
    out.span = span(end === "pass" ? 0 : W, arm);
    out.name = `Caisson haut d'angle en L ${tag}`;
    out.fronts.push(front("door", "Porte pliante haute", W + FRONT + 1.5, arm - 1.5));
  } else if (kind === "l") {
    const arm = wallArm(p, joint);
    out.cabinet = span(end === "pass" ? 0 : W, arm);
    out.name = `Haut d'angle en L ${tag}`;
    out.fronts.push(front("door", "Porte pliante haute", W + FRONT + 1.5, arm - 1.5));
  } else if (end === "pass") {
    const door = wallCornerDoor(p, joint);
    out.cabinet = span(0, wc + door);
    out.name = `Haut d'angle ${tag}`;
    out.fronts.push(front("blind", "Panneau d'angle haut", 0, wc), front("door", "Porte d'angle haute", wc + 1.5, wc + door - 1.5));
  } else out.fronts.push(front("filler", "Fileur d'angle haut", W + FRONT, wc));
  const own = p.cornerSizes?.[joint]?.wallShelves;
  if ((out.cabinet || out.span) && own !== undefined) out.shelves = Math.max(0, Math.min(CORNER_SHELVES, own));
  return out.cabinet ? { ...out, span: out.cabinet } : out;
}

const WALL = 'class="stroke-gray-500 dark:stroke-gray-400" stroke-width="5" stroke-linecap="square"';
const UNIT = 'class="fill-gray-100 stroke-gray-400 dark:fill-gray-700 dark:stroke-gray-500" stroke-width="1"';
const PICK = 'fill="var(--corner, #b08d57)" fill-opacity="0.35" stroke="var(--corner, #b08d57)" stroke-width="1.5"';
const DOOR = 'fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.5" stroke-dasharray="3 2"';

/** The corner seen from above, walls at the top and on the left (SVG, 64 × 64): what each kind looks like. */
export function cornerSketch(kind: CornerKind): string {
  const d = 22;
  const parts = [`<path d="M2 62 V2 H62" fill="none" ${WALL}/>`];
  // The other units of both runs, past the corner.
  const reach = isLCorner(kind) ? 40 : 26;
  const top = isDoorCorner(kind) ? 44 : reach;
  parts.push(`<rect x="${top}" y="4" width="${60 - top}" height="${d}" ${UNIT}/>`, `<rect x="4" y="${reach}" width="${d}" height="${60 - reach}" ${UNIT}/>`);
  if (kind === "dead") parts.push(`<rect x="4" y="4" width="${d}" height="${d}" class="fill-gray-300 dark:fill-gray-600"/>`, `<path d="M6 6 L${d + 2} ${d + 2} M${d + 2} 6 L6 ${d + 2}" class="stroke-gray-500" stroke-width="1"/>`);
  if (isDoorCorner(kind)) {
    parts.push(`<rect x="4" y="4" width="40" height="${d}" ${PICK}/>`, `<path d="M26 ${d + 4} A18 18 0 0 0 44 ${d + 22}" ${DOOR}/>`);
    if (kind === "magic") parts.push(`<rect x="28" y="9" width="12" height="12" fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.2"/>`, `<rect x="8" y="9" width="14" height="12" fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.2" stroke-dasharray="2 2"/>`);
    else if (kind === "lemans") parts.push(`<ellipse cx="33" cy="15" rx="9" ry="6" fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.2"/>`, `<ellipse cx="33" cy="${d + 16}" rx="9" ry="6" fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.2" stroke-dasharray="2 2"/>`);
    else parts.push(`<line x1="8" y1="15" x2="40" y2="15" stroke="var(--corner, #b08d57)" stroke-width="1"/>`);
  }
  if (isLCorner(kind)) {
    parts.push(`<path d="M4 4 H40 V${d + 4} H${d + 4} V40 H4 Z" ${PICK}/>`, `<path d="M${d + 4} ${d + 4} L40 ${d + 16} M${d + 4} ${d + 4} L${d + 16} 40" ${DOOR}/>`);
    if (kind === "diagonal") parts.push(`<path d="M40 ${d + 4} L${d + 4} 40" stroke="var(--corner, #b08d57)" stroke-width="2"/>`);
    // Three quarters of a circle, turning round the corner.
    if (kind === "carousel") parts.push(`<path d="M${d + 4} 6 A16 16 0 1 0 38 ${d + 4} L${d + 4} ${d + 4} Z" fill="none" stroke="var(--corner, #b08d57)" stroke-width="1.2"/>`);
  }
  return `<svg viewBox="0 0 64 64" class="size-11 shrink-0" aria-hidden="true">${parts.join("")}</svg>`;
}
