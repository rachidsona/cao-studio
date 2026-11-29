/**
 * Le menu d'une porte : un clic droit sur une porte (ou sa poignée) dans la vue, sans outil en cours. « Modifier les
 * portes… » règle celles d'un caisson dans un petit panneau au pointeur (app/door-panel.ts), comme les tiroirs, et
 * rouvre l'outil de celles d'une Répartition ou posées sur des niches, réglé comme elles sont. On l'ouvre ou la
 * ferme, on inverse son sens d'ouverture, on ôte ou remet ses poignées, on la renomme, on sélectionne le meuble entier,
 * on la change (en tiroirs ou en porte vitrée pour un caisson, en porte plate, à cadre ou vitrée pour une Répartition ou
 * une porte sur niches), on la supprime ; le caisson
 * de cuisine qui la porte s'isole pour être aménagé (app/cabinet-furnish.ts). Chaque
 * changement est une annulation (document/door-edit.ts).
 */
import { doorOf, withDoorFlipped, withDoorHandles, withDoorHinge, withDoorRemoved, withDoorStyle } from "../document/door-edit";
import { bodyLabel, findFeature, renameBody } from "../document/operations";
import type { CadDocument } from "../document/types";
import { el } from "../ui/dom";
import { openTreeMenu, type TreeMenuItem } from "../ui/tree-menu";
import type { Viewport } from "../viewport/viewport";
import type { Editor } from "./editor";
import { wholeSelection } from "./whole-element";
import { furnishCabinet, openInCabinet, STRAIGHT_TOOLS } from "./cabinet-furnish";
import { isolateMenuItem, lockMenuItem, modifyMenuItem, sameKindMenuItems } from "./isolate-selection";
import { openDoorsPanel } from "./door-panel";

const SIDE = { left: "à gauche", right: "à droite" } as const;

/** The styles a door can take, as the menu offers them (the one it has left out). */
const STYLES = [
  ["flat", "Portes plates"],
  ["frame", "Portes à cadre"],
  ["fluted", "Portes cannelées"],
  ["slats", "Portes à tasseaux"],
  ["glass", "Portes vitrées (cadre alu)"],
] as const;

/**
 * A name typed in a small field at the pointer; Entrée keeps it, Échap or a click beside leaves it. A name to give
 * (`what`: its label and its attribute) is kept even unchanged.
 */
export function askName(x: number, y: number, value: string, done: (name: string) => void, what?: { label: string; attr: string }): void {
  const input = el("input", { type: "text", value, class: "h-8 w-56 border border-sky-500 bg-white px-2 text-xs shadow-xl focus:outline-none dark:bg-gray-900", "aria-label": what?.label ?? "Nom de la porte", [what?.attr ?? "data-door-name"]: "" });
  const box = el("div", { class: "fixed z-50", style: `left:${Math.min(x, innerWidth - 240)}px;top:${Math.min(y, innerHeight - 40)}px` }, input);
  let ended = false;
  const end = (keep: boolean) => {
    // Entrée, then the blur of the field taken away: once.
    if (ended) return;
    ended = true;
    box.remove();
    const name = input.value.trim();
    if (keep && name && (what || name !== value)) done(name);
  };
  input.addEventListener("keydown", (event) => {
    event.stopPropagation();
    if (event.key === "Enter") end(true);
    if (event.key === "Escape") end(false);
  });
  input.addEventListener("blur", () => end(true));
  document.body.append(box);
  input.select();
  input.focus();
}

/** The menu of the door under the pointer; false when it is no door. */
export function openDoorMenu(event: MouseEvent, viewport: Viewport, editor: Editor, bodyId: string): boolean {
  const doc = editor.doc;
  const door = doorOf(doc, bodyId);
  if (!door) return false;
  const apply = (made: CadDocument | string, done: string) => {
    if (typeof made === "string") return editor.notify(made, "info");
    void editor.change(made);
    editor.notify(done, "success");
  };
  const name = bodyLabel(doc, bodyId);
  const f = findFeature(doc, door.feature);
  const pair = f?.type === "fronts" && f.layout === "doors";
  // Where the door was clicked: the niche behind it.
  const hit = viewport.pickFace(event as PointerEvent);
  const at = hit ? (hit.point.toArray() as [number, number, number]) : null;
  const whole = wholeSelection(doc, viewport.displayedBodies, bodyId);
  // The elements selected, alone in the view (app/isolate-selection.ts).
  const alone = isolateMenuItem(editor);
  // Their settings: a cabinet's in a small panel at the pointer; a Répartition's or over niches in their tool.
  const modify = f?.type === "fronts"
    ? () => openDoorsPanel(event.clientX, event.clientY, editor, f.id, bodyId)
    : f?.type === "niche" && door.kind === "partition"
      ? () => void editor.sketches.editOffset(f.sketch, f.partition)
      : f?.type === "niche" && door.kind === "niche"
        ? () => editor.sketches.startEquip("door", f.sketch, f)
        : null;
  const selection = modifyMenuItem(editor, viewport, bodyId);
  const items: TreeMenuItem[] = [
    { heading: name },
    ...(selection ? [{ label: selection[0], run: selection[1] }] : []),
    ...(modify ? [{ label: "Modifier les portes…", run: modify }] : []),
    ...[...sameKindMenuItems(editor, viewport, bodyId), lockMenuItem(editor, bodyId)].map(([label, run]) => ({ label, run })),
    { label: "Ouvrir / fermer la porte", run: () => document.dispatchEvent(new CustomEvent("cad:toggle-door", { detail: bodyId })) },
    {
      label: door.hinge ? `Ouvrir de l'autre côté (charnières ${SIDE[door.hinge === "left" ? "right" : "left"]})` : door.lift ? `Ouvrir de l'autre côté (vers le ${door.lift === "top" ? "bas" : "haut"})` : "Ouvrir de l'autre côté",
      disabled: pair,
      run: () => apply(withDoorFlipped(doc, bodyId), door.hinge ? `« ${name} » s'ouvre maintenant ${SIDE[door.hinge === "left" ? "right" : "left"]}.` : `« ${name} » s'ouvre maintenant de l'autre côté.`),
    },
    // A door over niches, of a Répartition, or a cabinet's one door: upwards (lift-up, on stays), downwards (a flap), or back on a side.
    ...(door.kind === "niche" || door.kind === "partition" || (door.kind === "fronts" && (door.hinge || door.lift))
      ? ([["top", "S'ouvre vers le haut (relevable)", "s'ouvre maintenant vers le haut"], ["bottom", "S'ouvre vers le bas (abattant)", "s'ouvre maintenant vers le bas"], ["left", "S'ouvre sur le côté", "s'ouvre maintenant sur le côté"]] as const)
          .filter(([hinge]) => (hinge === "left" ? !!door.lift : door.lift !== hinge))
          .map(([hinge, label, done]) => ({ label, run: () => apply(withDoorHinge(doc, bodyId, hinge), `« ${name} » ${done}.`) }))
      : []),
    ...(door.handles !== null ? [{ label: door.handles ? "Ôter les poignées" : "Mettre des poignées", run: () => apply(withDoorHandles(doc, bodyId), door.handles ? "Poignées ôtées." : "Poignées posées.") }] : []),
    { label: "Renommer…", run: () => askName(event.clientX, event.clientY, name, (next) => apply(renameBody(editor.doc, bodyId, next), `Porte renommée « ${next} ».`)) },
    "separator",
    ...(whole ? [{ label: `Sélectionner « ${whole.name} » entier`, run: () => {
      viewport.clearSelection();
      for (const id of whole.bodies) viewport.toggleInSelection("body", id);
    } }] : []),
    ...(f?.type === "fronts" ? [{ label: "Isoler et aménager le caisson", run: () => void furnishCabinet(editor, f.cabinet) }] : []),
    // Inside the cabinet behind the door, straight away: an accessory, shelves, drawers in the niche clicked.
    ...(f?.type === "fronts" && at ? STRAIGHT_TOOLS.map(([tool, label]) => ({ label, run: () => void openInCabinet(editor, f.cabinet, at, tool) })) : []),
    ...(alone ? [{ label: alone[0], run: alone[1] }] : []),
    ...(door.kind === "fronts" ? [{ label: "Remplacer par des tiroirs", run: () => apply(withDoorStyle(doc, bodyId), "Les portes sont devenues des tiroirs.") }] : []),
    ...((door.kind === "partition" || door.kind === "niche" || door.kind === "fronts") && (f?.type === "niche" || f?.type === "fronts")
      ? STYLES.filter(([style]) => style !== (f.style ?? "flat")).map(([style, label]) => ({ label, run: () => apply(withDoorStyle(doc, bodyId, style), `${label}.`) }))
      : []),
    "separator",
    { label: "Supprimer la porte", danger: true, run: () => apply(withDoorRemoved(doc, bodyId), `« ${name} » supprimée (Annuler la remet).`) },
  ];
  openTreeMenu(event.clientX, event.clientY, items);
  return true;
}
