/**
 * « Isoler la sélection » : plusieurs éléments choisis (Ctrl ou Maj + clic, une fenêtre, le navigateur) restent seuls
 * dans la vue pour y travailler, les autres cachés, comme « Isoler » de Fusion. Un élément est le meuble entier dont on
 * a choisi une pièce, une face ou une arête : un caisson avec ses façades, une Répartition avec ses panneaux et ses
 * niches, sinon le corps lui-même. Ce qu'on crée pendant ce temps se voit aussi. Bouton de la colonne Vue, touche I,
 * clic droit ; « Tout montrer » (ou I sans sélection) rend le reste. Quand quelque chose est déjà isolé (un mur vu
 * seul, un meuble), « Isoler » descend d'un cran : les pièces choisies seules (le cadre d'une façade de tiroir, une
 * étagère). La vue seulement : rien ne change dans le projet. Dans chaque menu du clic droit, « Modifier la sélection »
 * ouvre l'outil de l'élément cliqué (sinon choisi) : Façades pour une porte ou un tiroir, Caisson pour une étagère ou
 * un côté de caisson, le Plan de dressing pour des portes coulissantes, le Plan de cuisine sur son linéaire (« Fileurs »
 * pour un fileur) pour ce qu'il a fait ; sinon l'outil qui l'a fait, comme un double-clic dans l'arbre.
 */
import { bodyLabel, bodyOrigin, findFeature } from "../document/operations";
import { featureOfBody, type CadDocument } from "../document/types";
import { kitchenRunOf } from "../document/kitchen-floor";
import { capUnitOf, withCabinetFurnished } from "../document/cabinet-furnish";
import { partitionOf } from "../document/caisson-follow";
import { isLocked, lockOf, withLockToggled } from "../document/locks";
import { kindOf, sameKind } from "../document/same-kind";
import { kitchenRunOpen } from "./kitchen/kitchen-plan-tool";
import type { Viewport } from "../viewport/viewport";
import type { Editor } from "./editor";
import { elementOf, isolateElements, isolating, showAll } from "./zone-view";

/** The elements of the selection, by key (zone-view.ts, `elementOf`), each with a name. */
export function selectedElements(editor: Editor): Map<string, string> {
  const doc = editor.doc;
  const { bodies, faces, edges, vertices } = editor.picked.selection;
  const out = new Map<string, string>();
  for (const id of [...bodies, ...faces.map((p) => p.bodyId), ...edges.map((p) => p.bodyId), ...vertices.map((p) => p.bodyId)]) {
    const key = elementOf(doc, id);
    if (!out.has(key)) out.set(key, elementName(doc, key, id));
  }
  return out;
}

/** The pieces of the selection themselves (their bodies), each with its name. */
export function selectedPieces(editor: Editor): Map<string, string> {
  const doc = editor.doc;
  const { bodies, faces, edges, vertices } = editor.picked.selection;
  const out = new Map<string, string>();
  for (const id of [...bodies, ...faces.map((p) => p.bodyId), ...edges.map((p) => p.bodyId), ...vertices.map((p) => p.bodyId)]) out.set(bodyOrigin(doc, id), bodyLabel(doc, id));
  return out;
}

/** Inside what is isolated already, the pieces chosen alone; else the whole elements they belong to. */
const toIsolate = (editor: Editor) => (isolating() ? selectedPieces(editor) : selectedElements(editor));

/** The name of an element: its cabinet's or its Répartition's, else its body's. */
export function elementName(doc: CadDocument, key: string, bodyId: string): string {
  const owner = key.includes(":") ? findFeature(doc, key.slice(key.indexOf(":") + 1)) : undefined;
  return owner?.name ?? bodyLabel(doc, bodyId);
}

/** « 3 éléments isolés », « « Bas 2 portes » isolé ». */
export const isolatedText = (names: readonly string[]): string => (names.length === 1 ? `« ${names[0]} » isolé` : `${names.length} éléments isolés`);

/** Isolates the selection; with nothing selected, shows everything again when something is isolated. */
export function isolateSelection(editor: Editor): void {
  const elements = toIsolate(editor);
  if (elements.size) {
    isolateElements(new Set(elements.keys()), isolatedText([...elements.values()]));
    return editor.notify(`${isolatedText([...elements.values()])} : les autres sont cachés. « Tout montrer » (ou la touche I) les rend.`, "info");
  }
  if (isolating()) return showAll();
  editor.notify("Sélectionnez d'abord les éléments à isoler : Ctrl ou Maj + clic pour en ajouter, ou une fenêtre de sélection.", "info");
}

/**
 * « Modifier la sélection »: the main tool of the element clicked — else the first selected. A door or
 * a drawer front: the Façades tool; a shelf or a side of a cabinet: the Caisson tool; sliding doors: the Plan de
 * dressing; a corner unit's panel: the Façades of its door; made by the Plan de cuisine: the plan on its run, « L'angle » open, « Fileurs »
 * for a filler;
 * else the tool that made it (a Répartition's niche: its tool), as a double click in the tree. Null when it was made
 * by nothing one edits.
 */
export function modifyMenuItem(editor: Editor, viewport: Viewport, clicked?: string): [string, () => void] | null {
  const { bodies, faces, edges, vertices } = editor.picked.selection;
  const picked = [...bodies, ...faces.map((p) => p.bodyId), ...edges.map((p) => p.bodyId), ...vertices.map((p) => p.bodyId)];
  // The element the menu was opened on, else the first selected.
  const bodyId = clicked ?? picked[0];
  const feature = bodyId ? findFeature(editor.doc, featureOfBody(bodyId)) : undefined;
  if (!bodyId || !feature) return null;
  const label = picked.length ? "Modifier la sélection" : `Modifier « ${bodyLabel(editor.doc, bodyId)} »`;
  // A door or a drawer front: the Façades tool; a shelf, a side of a cabinet: the Caisson tool (its shelves set there);
  // sliding doors: the Plan de dressing, where they are set.
  // A caisson of the plan's casquette (or its door): made a caisson in Répartition in its place, its panel opened —
  // its cases, doors, shelves and niches set as the other caissons'.
  const cabinet = findFeature(editor.doc, feature.type === "fronts" ? feature.cabinet : feature.id);
  if (cabinet?.type === "cabinet" && capUnitOf(editor.doc, cabinet)) return [label, () => void capAsCaisson(editor, cabinet.id)];
  if (feature.type === "fronts" || feature.type === "cabinet") return [label, () => editor.editFeature(feature.id)];
  if (feature.type === "trim" && /coulissant/i.test(feature.name)) return [label, () => document.querySelector<HTMLElement>('[data-workshop="dressing-plan"]')?.click()];
  // A corner unit's panel of the Plan de cuisine: the Façades tool on the door beside it (never a new one).
  // Its unit: « Meuble d'angle (LeMans, Magic Corner) A » low, « Haut d'angle A » up, at the same end of the run.
  const m = /^(?:Porte|Panneau) d'angle( haute?)? (.+)$/.exec(feature.name);
  const corner = m ? editor.doc.features.find((f) => f.type === "cabinet" && f.name.startsWith(m[1] ? "Haut d'angle" : "Meuble d'angle") && f.name.endsWith(` ${m[2]}`)) : undefined;
  const door = corner && editor.doc.features.find((f) => f.type === "fronts" && f.cabinet === corner.id);
  if (door) return [label, () => editor.editFeature(door.id)];
  // Made by the Plan de cuisine (a filler, the worktop): the plan on its run, the block that sets it open — « Fileurs »
  // for a filler, « L'angle » for another corner piece.
  const owner = kitchenRunOf(editor.doc, feature.id);
  if (!owner) return [label, () => editor.editFeature(feature.id)];
  return [label, () => {
    // A body of the plan selected opens its run (app/kitchen/kitchen-plan-tool.ts).
    viewport.selectLevel({ bodies: [bodyId] }, false);
    const open = kitchenRunOpen();
    const name = `${feature.name} ${bodyLabel(editor.doc, bodyId)}`;
    // A filler first (a corner's filler too): its own card.
    const fold = /fileur/i.test(name) ? "fillers" : /d'angle/i.test(name) ? "corners" : null;
    if (fold && open?.plan === owner.plan && open.run === owner.run) open.show(fold);
  }];
}

/** The casquette caisson made a caisson in Répartition (one undo), its Répartition opened in the panel. */
async function capAsCaisson(editor: Editor, cabinetId: string): Promise<void> {
  const made = withCabinetFurnished(editor.doc, cabinetId);
  if (typeof made === "string") return editor.notify(made, "error");
  await editor.change(made.doc);
  if (made.notes.length) editor.notify(made.notes.join(" "), "info");
  const sketch = findFeature(editor.doc, made.sketch);
  const record = sketch?.type === "sketch" ? partitionOf(sketch) : undefined;
  if (record) editor.sketches.editOffset(made.sketch, record.id);
}

/** The line of a menu that isolates the selection (or shows everything again), or null: nothing to do. */
export function isolateMenuItem(editor: Editor): [string, () => void] | null {
  const count = toIsolate(editor).size;
  if (count && isolating()) return [count > 1 ? `Isoler ces ${count} pièces seules` : "Isoler la pièce seule", () => isolateSelection(editor)];
  if (count) return [count > 1 ? `Isoler la sélection (${count} éléments)` : "Isoler la sélection", () => isolateSelection(editor)];
  return isolating() ? ["Tout montrer", () => showAll()] : null;
}

export function bindIsolateSelection(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const button = root.querySelector<HTMLButtonElement>("[data-isolate-selection]");
  button?.addEventListener("click", () => isolateSelection(editor));
  document.addEventListener("cad:isolated", () => button?.setAttribute("aria-pressed", String(isolating())));
  window.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() !== "i" || event.metaKey || event.ctrlKey || event.altKey) return;
    if (root.dataset.mode !== "model" || viewport.inSketch || root.dataset.tool) return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable]")) return;
    event.preventDefault();
    isolateSelection(editor);
  });
}

/** The lock of the element clicked (document/locks.ts): « Verrouiller », or « Déverrouiller » when it is. */
export function lockMenuItem(editor: Editor, bodyId: string): [string, () => void] {
  const { name } = lockOf(editor.doc, bodyId);
  const on = isLocked(editor.doc, bodyId);
  return [on ? `Déverrouiller « ${name} »` : `Verrouiller « ${name} »`, () => {
    void editor.change(withLockToggled(editor.doc, bodyId));
    editor.notify(on ? `« ${name} » déverrouillé : il se déplace de nouveau.` : `« ${name} » verrouillé : il ne bouge plus tant qu'il l'est.`, "success");
  }];
}

/** « Tout pareil » (document/same-kind.ts): the pieces of the kind of the one clicked, on its wall and in the project, selected. */
export function sameKindMenuItems(editor: Editor, viewport: Viewport, bodyId: string): [string, () => void][] {
  const { word } = kindOf(editor.doc, bodyId);
  return (["wall", "all"] as const).flatMap((scope): [string, () => void][] => {
    const ids = sameKind(editor.doc, viewport.displayedBodies, bodyId, scope);
    if (ids.length < 2) return [];
    return [[`Sélectionner tout pareil « ${word} » ${scope === "wall" ? "de ce mur" : "du projet"} (${ids.length})`, () => {
      viewport.clearSelection();
      for (const id of ids) viewport.toggleInSelection("body", id);
      editor.notify(`${ids.length} pièces « ${word} » choisies : changez leur apparence, leur matière, ou cachez-les d'un coup.`, "info");
    }]];
  });
}
