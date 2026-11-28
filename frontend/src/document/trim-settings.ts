/**
 * Les réglages d'un plan de travail, d'une plinthe ou d'un fileur posé d'un plan de cuisine, lus depuis la pièce de la
 * 3D, et changés là (app/kitchen/trim-bar.ts) : ceux que le plan connaît, pour le mur de la pièce. Pur.
 */
import { kickOf, KICK_BACK } from "./kitchen-corners";
import { kitchenPlanIn, kitchenRunOf, withKitchenBuilt } from "./kitchen-floor";
import { kitchenFromPlan } from "./kitchen-plan-build";
import { kitchenRoomInfo } from "./kitchen-plan-room";
import { kitchenSizes, WORKTOP } from "./kitchen-plan-shapes";
import { findFeature } from "./operations";
import type { CadDocument } from "./types";
import { isFiller, isSpace } from "../features/kitchen-run-items";

export type TrimField = "thickness" | "ends" | "off" | "height" | "back" | "width";

export interface Trim {
  kind: "worktop" | "kick" | "filler";
  plan: string;
  run: string;
  name: string;
  thickness: number;
  ends: boolean;
  height: number;
  back: number;
  /** A filler put on the run: its item, its width. */
  item?: string;
  width: number;
}

/** What a piece of a plan is, as a worktop, a plinth or a filler put on its run; null otherwise. */
export function trimOf(doc: CadDocument, featureId: string): Trim | null {
  const f = findFeature(doc, featureId);
  const owner = f ? kitchenRunOf(doc, featureId) : null;
  const plan = owner ? kitchenPlanIn(doc, owner.plan) : undefined;
  if (!f || !owner || !plan) return null;
  const kind = /^Plan de travail/.test(f.name) ? "worktop" : /^Plinthe(?! d'angle)/.test(f.name) ? "kick" : /^Fileur posé/.test(f.name) ? "filler" : null;
  if (!kind) return null;
  // « Fileur posé A2 »: the 2nd filler put on run A, in the order the plan builds them.
  const nth = kind === "filler" ? Number(/(\d+)$/.exec(f.name)?.[1] ?? 0) : 0;
  const item = nth ? kitchenFromPlan(plan, kitchenRoomInfo(doc, plan)).fills[owner.run]?.placed.filter((p) => isFiller(p.item) && !isSpace(p.item))[nth - 1]?.item : undefined;
  if (kind === "filler" && !item) return null;
  return { kind, plan: owner.plan, run: owner.run, name: f.name, thickness: plan.worktopThickness ?? WORKTOP, ends: !!plan.worktopEnds, height: kitchenSizes(plan).plinth, back: kickOf(plan, owner.run).back, ...(item ? { item: item.id } : {}), width: item?.width ?? 0 };
}

/** The kitchen made again with that setting of the piece's wall changed. */
export function withTrimSet(doc: CadDocument, t: Trim, field: TrimField, value: number | boolean): CadDocument | string {
  const plan = kitchenPlanIn(doc, t.plan);
  if (!plan) return "Plan de cuisine introuvable.";
  const n = Number(value);
  const patch =
    field === "thickness" ? { worktopThickness: n }
    : field === "ends" ? { worktopEnds: value === true }
    : field === "off" ? (t.kind === "worktop" ? { noWorktop: { ...plan.noWorktop, [t.run]: true } } : { noKick: { ...plan.noKick, [t.run]: true } })
    : field === "height" ? { plinth: n }
    : field === "back" ? { kickSetback: { ...plan.kickSetback, [t.run]: Math.min(Math.max(n, 0), KICK_BACK.max) } }
    : { runs: { ...plan.runs, [t.run]: (plan.runs?.[t.run] ?? []).map((i) => (i.id === t.item ? { ...i, width: n } : i)) } };
  if (field === "thickness" && (n < 10 || n > 100)) return "Un plan de travail fait de 1 à 10 cm d'épaisseur.";
  if (field === "height" && (n < 50 || n > 250)) return "Une plinthe fait de 5 à 25 cm de haut.";
  if (field === "width" && (n < 10 || n > 300)) return "Un fileur fait de 1 à 30 cm.";
  const built = withKitchenBuilt(doc, t.plan, patch);
  return typeof built === "string" ? built : built.doc;
}
