/**
 * Une cote hors tout d'un élément (app/element-dims.ts) tapée : l'élément prend cette largeur, profondeur ou hauteur.
 * Un caisson (ou un meuble du plan) et une planche, comme leurs cotes de pièce (document/piece-size.ts) ; un caisson
 * en Répartition d'un Plan de cuisine, comme sa barre : sa place dans le linéaire pour sa largeur, sa Répartition pour
 * sa profondeur et — en haut — sa hauteur. Le reste se règle dans son outil, et le dit.
 */
import { caissonSizes, held, withCaissonSized } from "../document/caisson-unit";
import { withPieceSize } from "../document/piece-size";
import type { Axis, CadDocument } from "../document/types";
import { SPACE_WALL } from "../features/kitchen-run-items";
import { heldWidened, type Held } from "./kitchen/held-drag";

/** The element `key` (zone-view.ts elementOf; `body`: one of its bodies), `was` mm along the world `axis`, made `value` mm. */
export function elementSized(doc: CadDocument, key: string, body: string, axis: Axis, was: number, value: number): CadDocument | string {
  if (!key.startsWith("sketch:")) return withPieceSize(doc, body, axis, was, value);
  const at = held(doc, key.slice("sketch:".length));
  if (!at) return "Changez ses cotes dans sa Répartition (ses cotes de plan).";
  const along = Math.abs(at.sketch.frame!.xDir[axis]!) > 0.5;
  if (along) {
    const h: Held = { sketch: at.sketch, plan: at.planId, run: at.run, item: at.item.id, width: at.item.width };
    return heldWidened(doc, h, at.item.width + value - was);
  }
  if (axis === 2 && at.item.model !== SPACE_WALL) return "La hauteur d'un caisson du bas suit le plan de travail : changez-la dans le Plan de cuisine.";
  // By the difference: its box holds its doors too, its sizes do not.
  const now = caissonSizes(doc, at.sketch.id);
  if (!now) return "Ce caisson n'a plus de Répartition.";
  const sizes = withCaissonSized(doc, at.sketch.id, axis === 2 ? { height: now.height + value - was } : { depth: now.depth + value - was });
  return typeof sizes === "string" ? sizes : sizes.doc;
}
