/**
 * « Cacher » les hauts, la casquette ou le plan de travail d'un Plan de cuisine dans la 3D, d'un clic, pour atteindre
 * les meubles du dessous ; de même les portes et les surmeubles d'un Plan de dressing, pour travailler dans ses niches.
 * La vue seulement : rien ne change dans le projet, et chaque case se décoche pour les revoir.
 */
import { kitchenPlanIn, kitchenRunOf } from "../../document/kitchen-floor";
import { kitchenFromPlan } from "../../document/kitchen-plan-build";
import { kitchenRoomInfo } from "../../document/kitchen-plan-room";
import { bodyOrigin, findFeature } from "../../document/operations";
import { featureOfBody, type CadDocument } from "../../document/types";
import { el } from "../../ui/dom";
import { itemEntry, rowOf } from "../../features/kitchen-run-items";
import { selectedHeld } from "./held-drag";
import { doorsHidden } from "./strip-doors";
import type { Viewport } from "../../viewport/viewport";
import type { Editor } from "../editor";

/** « fronts »: the doors and drawer fronts of a kitchen plan's units (« Sans portes », app/kitchen/strip-doors.ts). */
export type HiddenRow = "wall" | "cap" | "worktop" | "doors" | "tops" | "fronts";
const LABELS: Record<HiddenRow, string> = { wall: "Hauts", cap: "Casquette", worktop: "Plan de travail", doors: "Portes", tops: "Surmeubles", fronts: "Sans portes" };
const KITCHEN: HiddenRow[] = ["wall", "cap", "worktop"];
export const DRESSING: HiddenRow[] = ["doors", "tops"];
const CAP = /^(Casquette|Bandeau de casquette|Bout de casquette|Panneau sous Casquette)\b/;
/** Above the worktop by this much (mm), a piece is of the wall units' row. */
const ABOVE = 50;

const hidden = new Set<HiddenRow>();
let context: { viewport: Viewport; editor: Editor } | null = null;

/** What a plan makes, by name: the row it is of, for those that can be hidden. */
export function planRows(doc: CadDocument, planId: string): Map<string, HiddenRow> {
  const plan = kitchenPlanIn(doc, planId);
  const out = new Map<string, HiddenRow>();
  if (!plan) return out;
  const { units, boxes } = kitchenFromPlan(plan, kitchenRoomInfo(doc, plan));
  const high = plan.worktopHeight + ABOVE;
  for (const u of units) if (CAP.test(u.name)) out.set(u.name, "cap");
  else if (u.origin[2] >= high) out.set(u.name, "wall");
  for (const b of boxes) if (b.kind === "worktop") out.set(b.name, "worktop");
  else if (CAP.test(b.name)) out.set(b.name, "cap");
  else if (Math.min(b.from[2], b.to[2]) >= high && b.kind !== "wall") out.set(b.name, "wall");
  return out;
}

const rows = new WeakMap<CadDocument, Map<string, Map<string, HiddenRow>>>();
/**
 * Whether a body is a door or a drawer front of a kitchen plan's unit: its fronts, or a caisson in Répartition's niche
 * of doors (shortcut: not its drawers' fronts, a niche of drawers being one with its boxes; to split when asked).
 */
function kitchenFront(doc: CadDocument, bodyId: string): boolean {
  const f = findFeature(doc, featureOfBody(bodyOrigin(doc, bodyId)));
  if (f?.type === "fronts") return !!kitchenRunOf(doc, f.cabinet);
  return f?.type === "niche" && (f.fill === "doors" || f.fill === "door") && !!selectedHeld(doc, [bodyId]);
}

/** The row of the plan a body is a piece of (a front: its cabinet's), or null. */
function rowOfBody(doc: CadDocument, bodyId: string): HiddenRow | null {
  const f = findFeature(doc, featureOfBody(bodyOrigin(doc, bodyId)));
  // A piece of a dressing plan's zone: its doors; the surmeubles over it, all their pieces.
  const sketch = f && "sketch" in f && typeof f.sketch === "string" ? f.sketch : undefined;
  for (const p of sketch ? doc.features : []) {
    const d = p.type === "sketch" ? p.dressingPlan : undefined;
    if (!d) continue;
    if (Object.values(d.tops ?? {}).includes(sketch!)) return "tops";
    if (Object.values(d.made ?? {}).includes(sketch!)) return f!.type === "niche" && (f.fill === "doors" || f.fill === "door") ? "doors" : null;
  }
  // A piece of a caisson in Répartition: the row of the room the plan keeps for it.
  const held = f && "sketch" in f && f.sketch ? selectedHeld(doc, [bodyId]) : null;
  const item = held ? kitchenPlanIn(doc, held.plan)?.runs?.[held.run]?.find((i) => i.id === held.item) : undefined;
  if (item) return rowOf(itemEntry(item)) === "wall" ? "wall" : null;
  const named = f?.type === "fronts" ? findFeature(doc, f.cabinet) : f;
  const owner = named ? kitchenRunOf(doc, named.id) : null;
  if (!named || !owner) return null;
  const known = rows.get(doc) ?? new Map<string, Map<string, HiddenRow>>();
  rows.set(doc, known);
  if (!known.has(owner.plan)) known.set(owner.plan, planRows(doc, owner.plan));
  return known.get(owner.plan)!.get(named.name) ?? null;
}

function apply(): void {
  if (!context || !hidden.size) return;
  const { viewport, editor } = context;
  const doc = editor.previewDoc ?? editor.doc;
  for (const id of viewport.displayedBodies) {
    const row = rowOfBody(doc, id);
    if ((row && hidden.has(row)) || (hidden.has("fronts") && kitchenFront(doc, id))) viewport.setBodyVisible(id, false);
  }
}

/** The boxes « Cacher : Hauts, Casquette, Plan de travail » (a dressing plan's: « Portes, Surmeubles »), `more` after them on their line. */
export function rowsToggle(which: readonly HiddenRow[] = KITCHEN, ...more: Node[]): HTMLElement {
  const boxes = which.map((row) => {
    const box = el("input", { type: "checkbox", checked: hidden.has(row), "aria-label": `Cacher : ${LABELS[row]}`, "data-hide-row": row });
    box.addEventListener("change", () => {
      setRowHidden(row, box.checked);
      box.blur();
    });
    return el("label", { class: "flex items-center gap-1 whitespace-nowrap" }, box, LABELS[row]);
  });
  const title = which === KITCHEN ? "Cochés : ces meubles de la cuisine sont cachés dans la 3D, pour atteindre ceux du dessous (la vue seulement)." : "Cochés : ces pièces du dressing sont cachées dans la 3D, pour travailler dans les niches (la vue seulement).";
  // A line of its own, « Cacher » never cut from its boxes, the boxes going to the next line when it is narrow.
  return el("div", { class: "flex w-full flex-wrap items-center gap-x-3 gap-y-1 text-2xs text-gray-500 dark:text-gray-400", title }, el("span", { class: "font-medium whitespace-nowrap" }, "Cacher :"), ...boxes, ...more);
}

/** A row hidden in the 3D, or shown again. */
export function setRowHidden(row: HiddenRow, on: boolean): void {
  if (on) hidden.add(row);
  else hidden.delete(row);
  if (!context) return;
  // Shown again, then hidden as the view has it (an isolation: app/zone-view.ts).
  if (!on) for (const id of context.viewport.displayedBodies) context.viewport.setBodyVisible(id, true);
  context.editor.render();
  apply();
}

/** After the isolation of a zone (bound after app/zone-view.ts): what is hidden stays so as the bodies are made again. */
export function bindRowsHidden(viewport: Viewport, editor: Editor): void {
  context = { viewport, editor };
  // « Sans portes » ticked in an earlier visit: the 3D without them too.
  if (doorsHidden()) hidden.add("fronts");
  const setBodies = viewport.setBodies.bind(viewport);
  viewport.setBodies = (bodies) => {
    setBodies(bodies);
    apply();
  };
  editor.afterRender(() => apply());
}
