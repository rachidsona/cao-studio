/**
 * « Sélectionner tout pareil » : les pièces de la même sorte que celle cliquée — toutes les portes, les façades de
 * tiroirs, les plinthes, les fileurs, les plans de travail… —, de son mur (son linéaire de cuisine) ou de tout le
 * projet, pour leur donner d'un coup une apparence, une matière, les cacher. La sorte : la famille de la pièce
 * (document/display-families.ts) et le premier mot de son nom (« Porte gauche », « Porte 2 » : porte). Pur.
 */
import { bodyFamily } from "./display-families";
import { kitchenRunOf } from "./kitchen-floor";
import { pieceItemOf } from "./kitchen-plan-add";
import { bodyLabel, bodyOrigin } from "./operations";
import { featureOfBody, type CadDocument } from "./types";

/** The kind of a piece, and the word said for it. */
export function kindOf(doc: CadDocument, bodyId: string): { key: string; word: string } {
  const label = bodyLabel(doc, bodyId).trim();
  const part = label.includes(" — ") ? label.slice(label.lastIndexOf(" — ") + 3) : label;
  const words = part.toLowerCase().replace(/\(.*?\)/g, " ").split(/\s+/).filter(Boolean);
  const first = words[0] ?? "";
  const word = first === "façade" && words[1] === "tiroir" ? "façade tiroir" : first === "plan" && words[1] === "de" ? `plan de ${words[2] ?? ""}`.trim() : first;
  return { key: `${bodyFamily(doc, bodyId)}:${word}`, word };
}

/** The wall a piece is on: its run of a kitchen plan (a unit's, a caisson's, its worktop's, its plinth's), or none. */
export function wallOf(doc: CadDocument, bodyId: string): string | null {
  const feature = featureOfBody(bodyOrigin(doc, bodyId));
  const held = pieceItemOf(doc, feature) ?? kitchenRunOf(doc, feature);
  return held ? `${held.plan}/${held.run}` : null;
}

/** The pieces shown of the same kind as that one: on its wall, or in the whole project. */
export function sameKind(doc: CadDocument, shown: readonly string[], bodyId: string, scope: "wall" | "all"): string[] {
  const { key } = kindOf(doc, bodyId);
  const wall = scope === "wall" ? wallOf(doc, bodyId) : null;
  if (scope === "wall" && !wall) return [];
  return shown.filter((id) => kindOf(doc, id).key === key && (!wall || wallOf(doc, id) === wall));
}
