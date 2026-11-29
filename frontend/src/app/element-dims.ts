/**
 * « Cotes de l'élément » (colonne Vue, à côté de « Cotes des pièces ») : un interrupteur qui cote l'élément choisi
 * dans la 3D comme une mise en plan — sa largeur, sa profondeur et sa hauteur hors tout, chacune sur une ligne de cote
 * fléchée, ses lignes d'attache partant de ses arêtes, la valeur dans la pastille orange des cotes. Le meuble entier
 * dont on a choisi une pièce (caisson et façades, Répartition…) ; plusieurs éléments choisis : chacun les siennes.
 * Les cotes se posent du côté qu'on voit, et suivent la vue quand elle s'arrête de tourner. Un clic sur une cote la fait
 * taper sur place, et l'élément la prend (app/element-size.ts). Gardé dans ce navigateur.
 */
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import type { Vec3 } from "../document/types";
import { formatLength } from "../measurements/units";
import { disposeFat, fatSegments } from "../viewport/fat-lines";
import type { Viewport } from "../viewport/viewport";
import { around, bodyBox } from "./cabinet-stick";
import type { Editor } from "./editor";
import { elementOf } from "./zone-view";
import { editValue } from "./dim-editor";
import { elementSized } from "./element-size";

const KEY = "cao.element-dims";
const COLOR = 0xf8500a;
/** How far off its edges a dimension line stands (mm), and its arrows' length. */
const OFF = 120;
const ARROW = 35;
/** More elements chosen than this: the first only are dimensioned. */
const MAX = 30;
/** A dimension line shorter than this on the screen (px) has its value written past its end. */
const LABEL_ROOM = 80;
/** How far beside a short line its value is set (px). */
const BESIDE = 28;
const AXIS = { width: 0, depth: 1, height: 2 } as const;

type Box = [Vec3, Vec3];
const v = (p: readonly number[]) => new THREE.Vector3(p[0], p[1], p[2]);

/**
 * A dimension line from `a` to `b` (world points on the element), set off by `out` (a unit vector away from it): its
 * two lines of attachment, the line itself and an arrow at each end. Pure.
 */
export function dimensionSegments(a: Vec3, b: Vec3, out: Vec3): THREE.Vector3[] {
  const [p, q, o] = [v(a), v(b), v(out)];
  const [pp, qq] = [p.clone().addScaledVector(o, OFF), q.clone().addScaledVector(o, OFF)];
  const along = qq.clone().sub(pp).normalize();
  // A short line (a board's thickness): arrows a third of it, not past each other.
  const arrow = Math.min(ARROW, p.distanceTo(q) / 3);
  const wing = (at: THREE.Vector3, dir: number) => [at, at.clone().addScaledVector(along, dir * arrow).addScaledVector(o, arrow * 0.4), at, at.clone().addScaledVector(along, dir * arrow).addScaledVector(o, -arrow * 0.4)];
  return [p, p.clone().addScaledVector(o, OFF * 1.25), q, q.clone().addScaledVector(o, OFF * 1.25), pp, qq, ...wing(pp, 1), ...wing(qq, -1)];
}

/**
 * The three dimensions of a box seen from `eye`, on the sides towards it: its width along its front edge on the floor,
 * its depth along its side edge on the floor, its height up its front corner — set off sideways, beside the box, never
 * across its face.
 */
export function boxDimensions(box: Box, eye: Vec3): { name: "width" | "depth" | "height"; a: Vec3; b: Vec3; out: Vec3; length: number }[] {
  const [lo, hi] = box;
  const near = (k: number) => (eye[k]! < (lo[k]! + hi[k]!) / 2 ? lo[k]! : hi[k]!);
  const sign = (k: number) => (eye[k]! < (lo[k]! + hi[k]!) / 2 ? -1 : 1);
  const [x, y] = [near(0), near(1)];
  return [
    { name: "width", a: [lo[0]!, y, lo[2]!], b: [hi[0]!, y, lo[2]!], out: [0, sign(1), 0], length: hi[0]! - lo[0]! },
    { name: "depth", a: [x, lo[1]!, lo[2]!], b: [x, hi[1]!, lo[2]!], out: [sign(0), 0, 0], length: hi[1]! - lo[1]! },
    { name: "height", a: [x, y, lo[2]!], b: [x, y, hi[2]!], out: [sign(0), 0, 0], length: hi[2]! - lo[2]! },
  ];
}

export function bindElementDims(root: HTMLElement, viewport: Viewport, editor: Editor): void {
  const button = root.querySelector<HTMLButtonElement>("[data-element-dims]");
  const group = new THREE.Group();
  group.renderOrder = 48;
  viewport.scene.add(group);
  let on = false;
  try {
    on = localStorage.getItem(KEY) === "1";
  } catch {
    // No storage: off.
  }
  let stamp = "";
  /** Where a point of the world is drawn on the screen (px). */
  const screen = (p: THREE.Vector3) => {
    const n = p.clone().project(viewport.camera);
    const c = viewport.renderer.domElement;
    return new THREE.Vector2(((n.x + 1) / 2) * c.clientWidth, ((1 - n.y) / 2) * c.clientHeight);
  };

  const clear = () => {
    for (const child of [...group.children]) {
      group.remove(child);
      if ((child as LineSegments2).isLineSegments2) disposeFat(child as LineSegments2);
    }
  };

  /** The elements chosen, each whole as « Isoler » takes it: its key, one of its bodies, its box. */
  const elements = (): { key: string; body: string; box: Box }[] => {
    const doc = editor.doc;
    const keys = new Set(editor.picked.selection.bodies.map((id) => elementOf(doc, id)));
    if (!keys.size) return [];
    const by = new Map<string, { body: string; boxes: Box[] }>();
    for (const id of viewport.displayedBodies) {
      const key = elementOf(doc, id);
      const b = keys.has(key) ? bodyBox(viewport, id) : null;
      if (b) by.set(key, { body: by.get(key)?.body ?? id, boxes: [...(by.get(key)?.boxes ?? []), b] });
    }
    return [...by].slice(0, MAX).flatMap(([key, e]) => ((box) => (box ? [{ key, body: e.body, box }] : []))(around(e.boxes)));
  };

  const draw = () => {
    clear();
    if (!on || root.dataset.mode !== "model") return;
    const eye = viewport.camera.position.toArray() as Vec3;
    for (const { key, body, box } of elements()) {
      for (const d of boxDimensions(box, eye)) {
        if (d.length < 1) continue;
        // Seen end on (its line a dot on the screen): unreadable, left out.
        const [p, q] = [v(d.a).addScaledVector(v(d.out), OFF), v(d.b).addScaledVector(v(d.out), OFF)];
        const px = screen(p).distanceTo(screen(q));
        if (px < 1) continue;
        group.add(fatSegments(dimensionSegments(d.a, d.b, d.out), COLOR, 2));
        const span = document.createElement("span");
        span.className = "cad-pill-dim";
        span.dataset.elementDim = d.name;
        span.textContent = formatLength(d.length, editor.unit);
        // Clicked: typed in its place, the element made to it (a value or a calculation, as the other dimensions).
        span.style.pointerEvents = "auto";
        span.title = "Cliquez pour taper la cote : l'élément la prend";
        span.addEventListener("pointerdown", (event) => event.stopPropagation());
        span.addEventListener("click", () => editValue(editor, span, d.length, (mm) => elementSized(editor.doc, key, body, AXIS[d.name], d.length, mm)));
        const label = new CSS2DObject(span);
        // In the middle of its line; too short for its value there (a thin board, a line seen almost end on): just
        // beside it, further off the element, so that it stays by its line and off the others.
        const mid = p.clone().add(q).multiplyScalar(0.5);
        const off = screen(mid).distanceTo(screen(mid.clone().addScaledVector(v(d.out), OFF)));
        label.position.copy(px >= LABEL_ROOM ? mid : mid.addScaledVector(v(d.out), OFF * Math.min(3, BESIDE / Math.max(off, 1))));
        group.add(label);
      }
    }
  };

  // Drawn again when the view stops turning (the sides seen change), the selection or the model changes.
  const look = () => [...viewport.camera.position.toArray()].map((n) => Math.round(n / 50)).join() + editor.picked.selection.bodies.join() + editor.unit;
  viewport.onEachFrame(() => {
    if (!on) return;
    const now = look();
    if (now !== stamp) {
      stamp = now;
      draw();
    }
  });
  const set = (value: boolean) => {
    on = value;
    try {
      localStorage.setItem(KEY, on ? "1" : "0");
    } catch {
      // Kept for this page only.
    }
    button?.setAttribute("aria-pressed", String(on));
    stamp = "";
    draw();
  };
  button?.addEventListener("click", () => set(!on));
  button?.setAttribute("aria-pressed", String(on));
  editor.afterRender(() => {
    stamp = "";
    if (on) draw();
  });
}
