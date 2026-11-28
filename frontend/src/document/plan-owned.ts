/**
 * Une pièce qu'un plan a faite — un meuble ou un caisson du Plan de cuisine, une zone du Plan de dressing, ses
 * planches, ses surmeubles — est refaite par son plan quand il change : une rotation, une symétrie ou une déformation
 * posée dessus serait effacée sans un mot. Ces outils le disent, et disent où la changer, au lieu de le faire. Pur.
 */
import { kitchenRunOf } from "./kitchen-floor";
import { pieceItemOf } from "./kitchen-plan-add";
import { bodyOrigin, bodyLabel, findFeature } from "./operations";
import { featureOfBody, type CadDocument } from "./types";

/** The plan a body (or a sketch) is a piece of: « cuisine », « dressing », or null. */
export function planOwner(doc: CadDocument, id: string): "cuisine" | "dressing" | null {
  const f = findFeature(doc, featureOfBody(bodyOrigin(doc, id)));
  if (!f) return null;
  const sketch = f.type === "sketch" ? f.id : "sketch" in f && typeof f.sketch === "string" ? f.sketch : undefined;
  const of = f.type === "fronts" ? f.cabinet : f.id;
  if (kitchenRunOf(doc, of) || pieceItemOf(doc, f.id)) return "cuisine";
  for (const p of doc.features) {
    const d = p.type === "sketch" ? p.dressingPlan : undefined;
    if (!d) continue;
    const made = [...Object.values(d.made ?? {}), ...Object.values(d.tops ?? {}), ...Object.values(d.boards ?? {}).flat()];
    if (made.includes(f.id) || (sketch && made.includes(sketch))) return "dressing";
  }
  return null;
}

/** Why this tool does not act on these pieces (the first one a plan made), or null. */
export function plannedRefusal(doc: CadDocument, ids: readonly string[], what: string): string | null {
  for (const id of ids) {
    const owner = planOwner(doc, id);
    if (!owner) continue;
    const name = findFeature(doc, id)?.type === "sketch" ? findFeature(doc, id)!.name : bodyLabel(doc, id);
    return owner === "cuisine"
      ? `« ${name} » est fait par le Plan de cuisine : ce geste (${what}) serait perdu quand la cuisine est refaite. Changez-le sur la bande du linéaire (largeur, profondeur, sens de la porte), ou isolez-le et aménagez-le (clic droit › Isoler et aménager).`
      : `« ${name} » est fait par le Plan de dressing : ce geste (${what}) serait perdu quand le plan est refait. Changez la zone dans le plan, ou ses niches avec leurs outils.`;
  }
  return null;
}
