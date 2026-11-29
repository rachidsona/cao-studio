/**
 * La place libre de chaque côté du caisson choisi, écrite dans la 3D au milieu de chaque vide, le long de son mur : en
 * direct pendant qu'on le glisse, et à cliquer quand il est posé, pour taper ce qui doit rester de ce côté (il glisse
 * d'autant ; app/cabinet-drag.ts). La valeur est posée sur une ligne de cote fléchée d'un bord à l'autre du vide.
 */
import * as THREE from "three";
import type { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { Vec3 } from "../../document/types";
import { disposeFat, fatSegments } from "../../viewport/fat-lines";
import type { Viewport } from "../../viewport/viewport";

/** The colour of the arrowed line of the free room: the colour of the dimensions of the view (--color-dimension). */
const LINE = 0xf8500a;

export interface RoomLabel {
  at: Vec3;
  /** The two edges of the free room: the line goes from one to the other, an arrow at each end. */
  ends: [Vec3, Vec3];
  text: string;
  /** Clicked: type what stays free on this side. */
  click?: (event: MouseEvent) => void;
}

export class RoomLabels {
  private readonly objects: CSS2DObject[];
  private lines: LineSegments2[] = [];

  constructor(private readonly viewport: Viewport) {
    this.objects = [0, 1].map((side) => {
      const span = document.createElement("span");
      span.className = "cad-room-dim";
      span.dataset.roomLabel = side ? "right" : "left";
      span.addEventListener("pointerdown", (event) => event.stopPropagation());
      const o = new CSS2DObject(span);
      o.visible = false;
      viewport.scene.add(o);
      return o;
    });
  }

  show(labels: readonly (RoomLabel | null)[]): void {
    for (const line of this.lines) (this.viewport.scene.remove(line), disposeFat(line));
    this.lines = labels.flatMap((label) => (label ? [arrowed(label.ends)] : []));
    for (const line of this.lines) this.viewport.scene.add(line);
    this.objects.forEach((o, k) => {
      const label = labels[k];
      const span = o.element as HTMLElement;
      o.visible = !!label;
      if (!label) return;
      o.position.copy(new THREE.Vector3(...label.at));
      span.textContent = label.text;
      span.style.pointerEvents = label.click ? "auto" : "none";
      span.style.cursor = label.click ? "pointer" : "";
      span.title = label.click ? "Cliquer pour taper la place libre de ce côté (une valeur ou un calcul) : le caisson glisse d'autant" : "";
      span.onclick = label.click ? (event) => (event.stopPropagation(), label.click!(event)) : null;
    });
  }

  hide(): void {
    this.show([]);
  }
}

/** A line from `a` to `b` with an arrow head at each end, its wings up and down. */
function arrowed([a, b]: [Vec3, Vec3]): LineSegments2 {
  const [p, q] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const dir = q.clone().sub(p);
  const head = Math.min(60, dir.length() / 3);
  dir.normalize();
  const wings = (tip: THREE.Vector3, back: number) =>
    [1, -1].flatMap((up) => [tip, tip.clone().addScaledVector(dir, back * head).add(new THREE.Vector3(0, 0, up * head * 0.5))]);
  return fatSegments([p, q, ...wings(p, 1), ...wings(q, -1)], LINE, 2.5);
}
