/**
 * Déplacer un caisson d'un geste : quand les pièces d'un seul caisson sont sélectionnées, deux poignées s'affichent
 * dans la barre du bas de la vue, avec ses cotes (app/cabinet-bar.ts). « ✥ » se tire : le caisson glisse le long de son mur (Maj : librement sur le sol), avec ses façades,
 * et s'arrête au ras des autres corps — contre le côté d'un voisin, dans l'alignement de son fond ou de sa façade,
 * au bout du plan de travail, contre un mur, au milieu de la place libre entre ses voisins (la barre dit ce qui reste de chaque côté). Il n'entre jamais dans un autre meuble : amené dedans, il est posé à côté
 * de lui, au ras, du côté le plus proche (features/box-clear.ts) — ce qu'il touchait déjà (la plinthe sous lui, la
 * crédence derrière) ne le gêne pas ; il ne traverse pas non plus un mur de la Pièce (document/cabinet-clear.ts) (Alt : sans aimant ni arrêt, pour le poser où l'on veut). Un clic sur « ✥ » sans tirer le colle à une face ou
 * un coin qu'on clique ensuite (app/cabinet-stick.ts). « ↔ » se tire pour changer sa largeur par son bout, l'autre restant en place. « ↻ » le tourne d'un quart de tour sur place. « ⧉ Dupliquer »
 * (Ctrl + D) en met une copie à côté — sur son linéaire quand le Plan de cuisine l'a fait
 * (document/unit-duplicate.ts) — et « ✕ » le supprime avec ses façades.
 * Le caisson choisi se prend aussi par lui-même dans la vue (il suit le pointeur passé quelques pixels) ; la place
 * libre de chaque côté est écrite dans la 3D, en direct, et se tape d'un clic (kitchen/room-labels.ts) ; les flèches le
 * poussent de 1 cm (Maj : 10 cm), un double-clic sur un côté le colle à ce qui est là. Un meuble d'un plan lâché sur un
 * autre l'échange, avec Ctrl s'insère, au-delà d'un angle passe au mur d'à côté (kitchen/unit-drop.ts).
 * Le document ne change qu'au lâcher, une annulation ; Échap rend le caisson à sa place. Rien ne s'affiche pendant un
 * outil.
 */
import { kitchenRunOf } from "../document/kitchen-floor";
import * as THREE from "three";
import { keepInRoom, roomKeepOuts, wallBody } from "../document/cabinet-clear";
import { cabinetAxes, slideCabinet, turnCabinet } from "../document/kitchen-catalog";
import { bodyOrigin, deleteFeatures, findFeature, setHidden, updateFeature } from "../document/operations";
import { withCabinetDuplicated, withHeldDuplicated, withLooseDuplicated } from "../document/unit-duplicate";
import { elementOf, isolateElements } from "./zone-view";
import { featureOfBody, type CabinetFeature, type CadDocument, type Vec3 } from "../document/types";
import { clearOf } from "../features/box-clear";
import { alignBox, middleOfRoom, pulledEdge, roomAlong, type Box } from "../features/smart-align";
import { cabinetKeptClear } from "../document/cabinet-clear";
import { cabinetProblem } from "../features/cabinet-parts";
import { heldAsCabinet, heldBodies, heldRemoved, heldSlid, heldWidened, selectedHeld, selectedLooseHeld, type Held } from "./kitchen/held-drag";
import { formatLength } from "../measurements/units";
import { bindOpenHand } from "./cabinet-hover";
import { editValue } from "./dim-editor";
import { RoomLabels, roomLabelsAround } from "./kitchen/room-labels";
import { dropMode, dropText, planRoom, unitOfDrag, withDrop, type DropMode } from "./kitchen/unit-drop";
import type { PlanItem } from "../document/kitchen-plan-add";
import { SnapGuides } from "../viewport/snap-guides";
import type { Viewport } from "../viewport/viewport";
import { cabinetBar } from "./cabinet-bar";
import { around, bodyBox, stickCabinet } from "./cabinet-stick";
import { selectedCabinet } from "./drivers-3d";
import type { Editor } from "./editor";

/** How near (px) a face of the dragged cabinet sticks to a face of another body. */
const STICK_PX = 12;
/** How near (px) it holds in the middle of the free room along its wall. */
const MIDDLE_PX = 8;

/** The bodies of the cabinet and of its fronts, as displayed. */
export function cabinetBodies(doc: CadDocument, bodies: readonly string[], cabinetId: string): string[] {
  return bodies.filter((id) => {
    const f = findFeature(doc, featureOfBody(bodyOrigin(doc, id)));
    return f?.id === cabinetId || (f?.type === "fronts" && f.cabinet === cabinetId);
  });
}

interface Drag {
  cabinet: CabinetFeature;
  /** Slid along its wall, or its width pulled by its end (« ↔ »): then the width it would have. */
  width?: number;
  /** A caisson in Répartition of a kitchen plan (kitchen/held-drag.ts), not a cabinet. */
  held?: Held;
  bodies: string[];
  box: Box;
  others: Box[];
  /** The others, and the walls with what lies behind them: it goes into none, through none. */
  solid: Box[];
  /** The height of the plane the pointer slides on, and where it was taken. */
  z: number;
  from: Vec3;
  delta: Vec3;
  /** Where the pointer went down on the grip (a click there, not a drag, sticks the cabinet to a face or corner). */
  screen: [number, number];
  /** From the pointer to the middle of the cabinet's top, on the screen. */
  offset: [number, number];
  /** A unit of a kitchen plan: let go on another, between two (Ctrl) or past a corner, the plan does it (kitchen/unit-drop.ts). */
  unit: PlanItem | null;
  mode: DropMode | null;
}

export function bindCabinetDrag(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const bar = cabinetBar(viewport);
  const guides = new SnapGuides(viewport.scene);
  let shown = "";
  let drag: Drag | null = null;
  /** The grip that slides (it says how far while dragged). */
  let slider: HTMLElement | null = null;
  /** The grip that pulls its width (it says the width while pulled). */
  let widener: HTMLElement | null = null;
  const labels = new RoomLabels(viewport);

  const clear = () => {
    bar.grips.replaceChildren();
    bar.refresh();
    shown = "";
    slider = null;
    widener = null;
  };

  const boxOf = (id: string) => bodyBox(viewport, id);
  /** The bodies a target body stands with: all its cabinet's, or itself alone. */
  const groupOf = (bodyId: string) => {
    const f = findFeature(editor.doc, featureOfBody(bodyOrigin(editor.doc, bodyId)));
    const cabinet = f?.type === "cabinet" ? f.id : f?.type === "fronts" ? f.cabinet : null;
    return cabinet ? cabinetBodies(editor.doc, viewport.displayedBodies, cabinet) : [bodyId];
  };

  /**
   * The pointer on the horizontal plane at this height (null when the view looks along it), shifted by `offset` px:
   * the grip is in the bar under the view, the cabinet follows the pointer as if it had been taken on its top.
   */
  const onPlane = (event: PointerEvent, z: number, offset: [number, number] = drag?.offset ?? [0, 0]): Vec3 | null => {
    const { origin, direction } = viewport.rayFromEvent({ clientX: event.clientX + offset[0], clientY: event.clientY + offset[1] } as PointerEvent);
    if (Math.abs(direction[2]) < 1e-6) return null;
    const t = (z - origin[2]) / direction[2];
    return t > 0 ? [origin[0] + direction[0] * t, origin[1] + direction[1] * t, z] : null;
  };

  const pose = (d: Drag | null, delta: Vec3 | null) => {
    for (const id of d?.bodies ?? []) viewport.setBodyPose(id, delta ? { rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1], translation: delta } : null);
  };

  const move = (event: PointerEvent) => {
    if (!drag) return;
    const p = onPlane(event, drag.z);
    if (!p) return;
    if (drag.width !== undefined) return pull(drag, p, event.altKey);
    let delta: Vec3 = [p[0] - drag.from[0], p[1] - drag.from[1], 0];
    // Over another unit of its wall, between two with Ctrl, past a corner: shown where the pointer is, done when let go.
    const raw = along(drag, delta);
    drag.mode = drag.unit && !event.altKey ? dropMode(editor.doc, drag.unit, [(drag.box[0][0] + drag.box[1][0]) / 2 + raw[0], (drag.box[0][1] + drag.box[1][1]) / 2 + raw[1], 0], event.ctrlKey || event.metaKey) : null;
    if (drag.mode) {
      drag.delta = raw;
      pose(drag, raw);
      guides.clear();
      labels.hide();
      if (slider) slider.textContent = dropText(drag.mode);
      return;
    }
    const free = event.shiftKey && !drag.held && !kitchenRunOf(editor.doc, drag.cabinet.id);
    // Along its wall (its width), unless Maj frees it on the floor (a unit or a caisson of a plan: along its wall only, the plan keeps no other place).
    if (!free) {
      const { along } = cabinetAxes(drag.cabinet.rotation ?? 0);
      const s = delta[0] * along[0] + delta[1] * along[1];
      delta = [along[0] * s, along[1] * s, 0];
    }
    const axes = free ? [0, 1] : [Math.abs(cabinetAxes(drag.cabinet.rotation ?? 0).along[0]) ? 0 : 1];
    let lines: [Vec3, Vec3][] = [];
    if (!event.altKey) ({ translate: delta, guides: lines } = alignBox(drag.box, drag.others, delta, axes, STICK_PX * viewport.worldPerPixel()));
    // Along its wall, it holds in the middle of the free room between its neighbours (as on the run's strip).
    const middle = event.altKey || free ? null : middleOfRoom(drag.box, drag.others, delta, axes[0]!, MIDDLE_PX * viewport.worldPerPixel());
    if (middle) ({ translate: delta, guides: lines } = middle);
    delta = delta.map(Math.round) as Vec3;
    // Never into another piece of furniture: beside it, flush (no place clear on its path: where it was).
    const clear = event.altKey ? delta : keepInRoom(editor.doc, drag.box, clearOf(drag.box, drag.solid, delta, axes) ?? [0, 0, 0]);
    if (clear && clear !== delta) lines = [];
    delta = clear ?? [0, 0, 0];
    drag.delta = delta;
    pose(drag, delta);
    guides.show(lines, viewport);
    const moved = Math.hypot(delta[0], delta[1]);
    // What stays free on each side of it, along its wall.
    const [lo, hi] = free ? [-Infinity, Infinity] : ((drag.unit && planRoom(editor.doc, drag.unit, drag.box, axes[0]!)) || roomAlong(drag.box, drag.others, delta, axes[0]!));
    const sides = [drag.box[0][axes[0]!]! + delta[axes[0]!]! - lo, hi - drag.box[1][axes[0]!]! - delta[axes[0]!]!].filter(Number.isFinite).map((v) => formatLength(Math.max(0, v), editor.unit));
    if (slider) slider.textContent = `✥ ${formatLength(moved, editor.unit)}${sides.length === 2 ? ` — ${sides.join(" | ")}${middle ? " (milieu)" : ""}` : ""}`;
    labels.show(free ? [] : roomLabels(drag.box, delta, axes[0]!, [lo, hi]));
  };

  /** A move along the cabinet's wall only. */
  const along = (d: Pick<Drag, "cabinet">, delta: Vec3): Vec3 => {
    const a = cabinetAxes(d.cabinet.rotation ?? 0).along;
    const s = delta[0] * a[0] + delta[1] * a[1];
    return [Math.round(a[0] * s), Math.round(a[1] * s), 0];
  };

  /** The free room on each side of the box moved by `delta`, written in the middle of each, in front, half way up. */
  const roomLabels = (box: Box, delta: Vec3, axis: number, room: [number, number], click?: (side: 0 | 1, free: number, event: MouseEvent) => void) => roomLabelsAround(box, delta, axis, room, editor.unit, click);

  /** Its end pulled along its wall, from its other end: held on a neighbour's face, stopped before the next body. */
  const pull = (d: Drag, p: Vec3, free: boolean) => {
    const { along } = cabinetAxes(d.cabinet.rotation ?? 0);
    const axis = Math.abs(along[0]) ? 0 : 1;
    const sign = (along[axis] > 0 ? 1 : -1) as 1 | -1;
    const by = (p[0] - d.from[0]) * along[0] + (p[1] - d.from[1]) * along[1];
    const made = free ? { by, guides: [] } : pulledEdge(d.box, d.others, axis, sign, by, STICK_PX * viewport.worldPerPixel());
    d.width = Math.max(100, Math.round(d.cabinet.width + made.by));
    // Seen stretched from its other end, until it is let go.
    const s = d.width / d.cabinet.width;
    const fixed = sign > 0 ? d.box[0][axis]! : d.box[1][axis]!;
    const rotation = [1, 0, 0, 0, 1, 0, 0, 0, 1];
    rotation[axis * 4] = s;
    const translation: Vec3 = [0, 0, 0];
    translation[axis] = fixed * (1 - s);
    for (const id of d.bodies) viewport.setBodyPose(id, { rotation, translation });
    guides.show(made.guides, viewport);
    if (widener) widener.textContent = `↔ ${formatLength(d.width, editor.unit)}`;
  };

  /** Its width made `width`: as typed in the bar (against a wall or a neighbour, slid flush or refused, document/cabinet-clear.ts). */
  const widened = (cabinet: CabinetFeature, width: number): CadDocument | string => {
    if (cabinet.expressions?.width?.trim()) return `Sa largeur suit la formule « ${cabinet.expressions.width} » : changez-la dans Atelier › Paramètres.`;
    const next = { ...cabinet, width };
    const kept = cabinetProblem(next) ?? cabinetKeptClear(editor.doc, next);
    return typeof kept === "string" ? kept : updateFeature(editor.doc, cabinet.id, () => kept);
  };
  const widen = async (cabinet: CabinetFeature, width: number) => {
    const made = widened(cabinet, width);
    if (typeof made === "string") return editor.notify(made, "error");
    await editor.change(made);
    editor.notify(`${cabinet.name} : largeur ${formatLength(width, editor.unit)}.`, "success");
  };

  const finish = async (apply: boolean, click = false) => {
    const d = drag;
    if (!d) return;
    drag = null;
    delete document.documentElement.dataset.carrying;
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", up);
    window.removeEventListener("keydown", key, true);
    guides.clear();
    if (d.width !== undefined) {
      const made = apply && Math.abs(d.width - d.cabinet.width) >= 1 && d.held ? heldWidened(editor.doc, d.held, d.width) : null;
      if (typeof made === "string") editor.notify(made, "error");
      else if (made) await editor.change(made);
      else if (apply && Math.abs(d.width - d.cabinet.width) >= 1) await widen(d.cabinet, d.width);
      pose(d, null);
      // A click on ↔ (not pulled): its width typed in its place, as the other dimensions of the view.
      if (click && widener) editValue(editor, widener, d.cabinet.width, (mm) => (d.held ? heldWidened(editor.doc, d.held, mm) : widened(d.cabinet, mm)));
      return show(true);
    }
    labels.hide();
    if (apply && d.mode && d.unit) {
      const made = withDrop(editor.doc, d.unit, d.mode);
      pose(d, null);
      if (typeof made === "string") editor.notify(made, "error");
      else await editor.change(made).then(() => editor.notify(`${d.cabinet.name} : ${dropText(d.mode!).slice(2)}.`, "success"));
      return show(true);
    }
    if (apply && Math.hypot(d.delta[0], d.delta[1]) >= 1) {
      await editor.change(d.held ? heldSlid(editor.doc, d.held, d.delta) : updateFeature(editor.doc, d.cabinet.id, (f) => (f.type === "cabinet" ? slideCabinet(f, d.delta) : f)));
      editor.notify(`${d.cabinet.name} déplacé de ${formatLength(Math.hypot(d.delta[0], d.delta[1]), editor.unit)}.`, "success");
    }
    pose(d, null);
    show(true);
    if (click && !d.held) stickCabinet(viewport, editor, d.cabinet, d.bodies, groupOf, () => show(true));
  };
  const up = (event: PointerEvent) => void finish(true, !!drag && Math.hypot(event.clientX - drag.screen[0], event.clientY - drag.screen[1]) <= 4);
  const key = (event: KeyboardEvent) => {
    if (event.key !== "Escape") return;
    event.stopPropagation();
    void finish(false);
  };

  /** The cabinet (or caisson) as displayed: its bodies, its box, the others' boxes, and those it never goes into. */
  const context = (cabinet: CabinetFeature, held?: Held) => {
    const bodies = held ? heldBodies(editor.doc, viewport.displayedBodies, held) : cabinetBodies(editor.doc, viewport.displayedBodies, cabinet.id);
    const box = around(bodies.map(boxOf).filter((b): b is Box => !!b));
    if (!box) return null;
    const own = new Set(bodies);
    const others = viewport.displayedBodies.filter((id) => !own.has(id)).map(boxOf).filter((b): b is Box => !!b);
    const wall = wallBody(editor.doc);
    // What is already inside it (the fridge of a surround, an oven in its column) goes with it, it is no obstacle.
    const inside = (b: Box) => [0, 1, 2].every((k) => b[0][k]! < box[1][k]! - 1 && b[1][k]! > box[0][k]! + 1);
    const solid = [...viewport.displayedBodies.filter((id) => !own.has(id) && !wall(id)).map(boxOf).filter((b): b is Box => !!b && !inside(b)), ...roomKeepOuts(editor.doc)];
    const axis = Math.abs(cabinetAxes(cabinet.rotation ?? 0).along[0]) ? 0 : 1;
    // Its room along its wall: a unit of a plan's, as the plan has it; else what the bodies of the 3D leave.
    const unit = unitOfDrag(editor.doc, cabinet.id, held);
    const planned = unit ? planRoom(editor.doc, unit, box, axis) : null;
    const room = planned ?? roomAlong(box, others, [0, 0, 0], axis);
    return { bodies, box, others, solid, axis, room, planned: !!planned };
  };

  /** Taken by its grip (in the bar: as if taken on its top), or by itself in the view (`grab`: where the pointer is). */
  const start = (cabinet: CabinetFeature, event: PointerEvent, widthPull = false, held?: Held, grab = false) => {
    const c = context(cabinet, held);
    if (!c) return;
    const { bodies, box, others, solid } = c;
    const z = box[1][2];
    const top = new THREE.Vector3((box[0][0] + box[1][0]) / 2, (box[0][1] + box[1][1]) / 2, z).project(viewport.camera);
    const rect = viewport.renderer.domElement.getBoundingClientRect();
    const offset: [number, number] = grab ? [0, 0] : [rect.left + ((top.x + 1) / 2) * rect.width - event.clientX, rect.top + ((1 - top.y) / 2) * rect.height - event.clientY];
    const from = onPlane(event, z, offset);
    if (!from) return;
    drag = { cabinet, bodies, box, others, solid, z, from, delta: [0, 0, 0], screen: [event.clientX, event.clientY], offset, unit: widthPull ? null : unitOfDrag(editor.doc, cabinet.id, held), mode: null, ...(widthPull ? { width: cabinet.width } : {}), ...(held ? { held } : {}) };
    // The pointer shows what is being done, over anything it passes: carried (✥) or pulled wider (↔).
    document.documentElement.dataset.carrying = widthPull ? "width" : "move";
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("keydown", key, true);
  };

  const grip = (text: string, title: string, label: string) => {
    const span = document.createElement("span");
    span.className = "cad-measure cad-grip";
    span.style.pointerEvents = "auto";
    span.textContent = text;
    span.title = title;
    span.setAttribute("aria-label", label);
    return span;
  };

  const show = (force = false) => {
    if (drag) return;
    const own = root.dataset.tool ? null : selectedCabinet(editor);
    // A caisson in Répartition of a kitchen plan: slid and pulled as a unit of the plan.
    const held = own || root.dataset.tool ? null : (selectedHeld(editor.doc, editor.picked.selection.bodies) ?? selectedLooseHeld(editor.doc, editor.picked.selection.bodies));
    const cabinet = own ?? (held ? heldAsCabinet(held) : null);
    current = cabinet ? { cabinet, held: held ?? undefined } : null;
    restLabels();
    if (!cabinet) return clear();
    const stamp = JSON.stringify(cabinet);
    if (stamp === shown && !force) return;
    clear();
    shown = stamp;
    const slide = grip("✥ Déplacer", "Tirez pour faire glisser le caisson le long de son mur : il s'arrête à côté des autres meubles, jamais dedans (Maj : librement sur le sol, Alt : sans aimant ni arrêt, Échap : annuler) ; cliquez, puis cliquez une face ou un coin d'un autre meuble pour l'y coller", "Déplacer le caisson");
    slide.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      start(cabinet, event, false, held ?? undefined);
    });
    const turn = grip("↻", "Tourner le caisson d'un quart de tour sur place", "Tourner le caisson");
    turn.style.cursor = "pointer";
    turn.addEventListener("pointerdown", (event) => event.stopPropagation());
    turn.addEventListener("click", (event) => {
      event.stopPropagation();
      void editor.change(updateFeature(editor.doc, cabinet.id, (f) => (f.type === "cabinet" ? turnCabinet(f) : f)));
    });
    // A copy of it beside it (on its run, when the plan made it), and itself taken away.
    const act = (text: string, title: string, label: string, go: () => void) => {
      const g = grip(text, title, label);
      g.style.cursor = "pointer";
      g.addEventListener("pointerdown", (event) => event.stopPropagation());
      g.addEventListener("click", (event) => (event.stopPropagation(), go()));
      return g;
    };
    const copy = act("⧉ Dupliquer", "Une copie du caisson à côté de lui ; sur un linéaire du Plan de cuisine, juste après lui s'il y a la place, avec son intérieur (Ctrl + D)", "Dupliquer le caisson", () => (held ? duplicateHeld(held) : duplicate(cabinet.id)));
    const remove = act("✕ Supprimer", "Supprimer le caisson et ses façades ; sur un linéaire, sa place reste libre pour un autre meuble (Suppr)", "Supprimer le caisson", () => void editor.change(held ? heldRemoved(editor.doc, held) : deleteFeatures(editor.doc, [cabinet.id]).next));
    const bodies = () => (held ? heldBodies(editor.doc, viewport.displayedBodies, held) : cabinetBodies(editor.doc, viewport.displayedBodies, cabinet.id));
    const hide = act("Cacher", "Cacher le caisson ; le navigateur (œil) ou « Tout montrer » le remontre", "Cacher le caisson", () => void editor.change(setHidden(editor.doc, [...new Set(bodies().map((b) => bodyOrigin(editor.doc, b)))], true)));
    const alone = act("Isoler", "Ne montrer que ce caisson ; « Tout montrer » rend le reste", "Isoler le caisson", () => isolateElements(new Set(bodies().map((b) => elementOf(editor.doc, b))), cabinet.name));
    const wide = grip("↔", "Tirez pour changer sa largeur par son bout, l'autre restant en place : il s'arrête contre un voisin ou s'aligne sur lui (Alt : sans aimant, Échap : annuler) ; cliquez pour la taper", "Tirer la largeur du caisson");
    wide.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      event.preventDefault();
      start(cabinet, event, true, held ?? undefined);
    });
    // A unit of a plan always faces the room: no turning it (the plan would make it again unturned).
    // A caisson alone has no room of a plan to widen: its width is set in its Répartition.
    bar.grips.replaceChildren(...(held && !held.plan ? [slide, copy, hide, alone, remove] : held || kitchenRunOf(editor.doc, cabinet.id) ? [slide, wide, copy, hide, alone, remove] : [slide, wide, turn, copy, hide, alone, remove]));
    bar.refresh();
    slider = slide;
    widener = wide;
  };

  /** The cabinet (or caisson) chosen, as the grips have it. */
  let current: { cabinet: CabinetFeature; held?: Held } | null = null;

  /** Slid by `delta` along its wall, flush against what is in the way, as a drag let go. */
  /** The document with the caisson slid by `wanted` along its wall, kept in its room; or why it cannot go. */
  const slid = (cabinet: CabinetFeature, held: Held | undefined, wanted: Vec3): CadDocument | string => {
    const c = context(cabinet, held);
    if (!c) return `${cabinet.name} n'est plus là.`;
    // Within its room along its wall, and never into a body.
    const by = Math.min(Math.max(wanted[c.axis]!, c.room[0] - c.box[0][c.axis]!), c.room[1] - c.box[1][c.axis]!);
    const kept: Vec3 = [0, 0, 0];
    kept[c.axis] = by;
    // A unit of a plan: its room on the run says it all (the plan keeps units out of one another); else the bodies of the 3D.
    const delta = c.planned ? kept : keepInRoom(editor.doc, c.box, clearOf(c.box, c.solid, kept, [c.axis]) ?? [0, 0, 0]);
    if (Math.hypot(delta[0], delta[1]) < 0.5) return `${cabinet.name} ne peut pas aller plus loin de ce côté.`;
    return held ? heldSlid(editor.doc, held, delta) : updateFeature(editor.doc, cabinet.id, (f) => (f.type === "cabinet" ? slideCabinet(f, delta) : f));
  };
  const slideBy = async (cabinet: CabinetFeature, held: Held | undefined, wanted: Vec3) => {
    const made = slid(cabinet, held, wanted);
    if (typeof made === "string") return editor.notify(made, "info");
    await editor.change(made);
  };

  /** The free room on each side of the caisson chosen, clicked to type it (it slides by the difference). */
  const restLabels = () => {
    const c = current && !drag && !root.dataset.tool ? context(current.cabinet, current.held) : null;
    if (!c || !current) return labels.hide();
    const { cabinet, held } = current;
    labels.show(roomLabels(c.box, [0, 0, 0], c.axis, c.room, (side, free, event) => {
      // Typed in its place, as the other dimensions of the view: what stays free on the left grows, it goes right; 0: none left, against what is there.
      editValue(editor, event.currentTarget as HTMLElement, free, (mm) => {
        const wanted: Vec3 = [0, 0, 0];
        wanted[c.axis] = (mm - free) * (side === 0 ? 1 : -1);
        return slid(cabinet, held, wanted);
      }, undefined, true);
    }));
  };

  // The arrows of the keyboard, on the caisson chosen: 1 cm along its wall (Maj: 10 cm), the way the arrow points on the screen.
  window.addEventListener("keydown", (event) => {
    if ((event.key !== "ArrowLeft" && event.key !== "ArrowRight") || !current || drag || root.dataset.tool || root.dataset.mode !== "model") return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [data-run-strip], [role='tree'], [role='tablist'], [role='menu']")) return;
    event.preventDefault();
    const { cabinet, held } = current;
    const a = cabinetAxes(cabinet.rotation ?? 0).along;
    const c = context(cabinet, held);
    if (!c) return;
    // Which way « along » goes on the screen.
    const p0 = new THREE.Vector3(c.box[0][0], c.box[0][1], c.box[0][2]).project(viewport.camera);
    const p1 = new THREE.Vector3(c.box[0][0] + a[0] * 100, c.box[0][1] + a[1] * 100, c.box[0][2]).project(viewport.camera);
    const sign = (event.key === "ArrowRight" ? 1 : -1) * (p1.x >= p0.x ? 1 : -1);
    const step = (event.shiftKey ? 100 : 10) * sign;
    void slideBy(cabinet, held, [a[0] * step, a[1] * step, 0]);
  });

  // A double-click on a side of the caisson chosen: it goes against what is on that side (a neighbour, a wall).
  viewport.renderer.domElement.addEventListener("dblclick", (event) => {
    if (!current || drag || root.dataset.tool || root.dataset.mode !== "model") return;
    const { cabinet, held } = current;
    const c = context(cabinet, held);
    const hit = c ? viewport.pickFace(event as PointerEvent) : null;
    if (!c || !hit || !c.bodies.includes(hit.bodyId)) return;
    const x = hit.point.getComponent(c.axis);
    const side = Math.abs(x - c.box[0][c.axis]!) < 25 ? 0 : Math.abs(x - c.box[1][c.axis]!) < 25 ? 1 : null;
    if (side === null) return;
    const [lo, hi] = c.room;
    const by = side === 0 ? lo - c.box[0][c.axis]! : hi - c.box[1][c.axis]!;
    if (!Number.isFinite(by)) return editor.notify("Rien de ce côté pour s'y coller.", "info");
    const wanted: Vec3 = [0, 0, 0];
    wanted[c.axis] = by;
    void slideBy(cabinet, held, wanted);
  });

  // The caisson chosen taken by itself in the view (not its grip): it follows the pointer once it has moved a little;
  // a plain click still picks a piece of it, and a press anywhere else still turns the view.
  let armed: { event: PointerEvent; camera: THREE.Vector3; target: THREE.Vector3 } | null = null;
  viewport.renderer.domElement.addEventListener("pointerdown", (event) => {
    armed = null;
    if (!current || drag || event.button !== 0 || event.shiftKey || root.dataset.tool || root.dataset.mode !== "model" || viewport.inSketch) return;
    const c = context(current.cabinet, current.held);
    const hit = c ? viewport.pickFace(event) : null;
    if (!c || !hit || !c.bodies.includes(hit.bodyId)) return;
    const { camera, controls } = viewport.rig;
    armed = { event, camera: camera.position.clone(), target: controls.target.clone() };
  }, true);
  window.addEventListener("pointermove", (event) => {
    if (!armed || !current || drag || (event.buttons & 1) === 0) return;
    if (Math.hypot(event.clientX - armed.event.clientX, event.clientY - armed.event.clientY) < 6) return;
    const { camera, controls } = viewport.rig;
    // The view turned the first pixels: its momentum spent at once (no damping), then back where it was, and still
    // while the caisson is carried.
    const damping = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = damping;
    controls.enabled = false;
    camera.position.copy(armed.camera);
    controls.target.copy(armed.target);
    camera.lookAt(controls.target);
    controls.update();
    const pressed = armed.event;
    armed = null;
    start(current.cabinet, pressed, false, current.held, true);
    move(event);
  });
  window.addEventListener("pointerup", () => {
    armed = null;
    viewport.rig.controls.enabled = true;
  });
  bindOpenHand(viewport, () => (current && !drag && !root.dataset.tool && root.dataset.mode === "model" ? (current.held ? heldBodies(editor.doc, viewport.displayedBodies, current.held) : cabinetBodies(editor.doc, viewport.displayedBodies, current.cabinet.id)) : []));

  const duplicateHeld = (held: Held) => {
    const made = held.plan ? withHeldDuplicated(editor.doc, held.sketch.id) : withLooseDuplicated(editor.doc, held.sketch.id);
    if (typeof made === "string") return editor.notify(made, "error");
    void editor.change(made.doc);
    editor.notify(made.note, "success");
  };
  const duplicate = (id: string) => {
    const made = withCabinetDuplicated(editor.doc, id);
    if (typeof made === "string") return editor.notify(made, "error");
    void editor.change(made.doc);
    editor.notify(made.note, "success");
  };
  // Ctrl + D on the cabinet selected (not while typing, nor in a tool, nor on the run's strip, which has its own).
  window.addEventListener("keydown", (event) => {
    if (!(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== "d" || root.dataset.tool || root.dataset.mode !== "model") return;
    if (event.target instanceof Element && event.target.closest("input, textarea, select, [contenteditable], [data-run-strip]")) return;
    const cabinet = selectedCabinet(editor);
    if (!cabinet) return;
    event.preventDefault();
    duplicate(cabinet.id);
  });

  editor.afterRender(() => {
    show();
  });
}
