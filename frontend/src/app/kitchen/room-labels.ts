/**
 * La place libre de chaque côté du caisson choisi, écrite dans la 3D au milieu de chaque vide, le long de son mur : en
 * direct pendant qu'on le glisse, et à cliquer quand il est posé, pour taper ce qui doit rester de ce côté (il glisse
 * d'autant ; app/cabinet-drag.ts).
 */
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import type { Vec3 } from "../../document/types";
import type { Viewport } from "../../viewport/viewport";

export interface RoomLabel {
  at: Vec3;
  text: string;
  /** Clicked: type what stays free on this side. */
  click?: (event: MouseEvent) => void;
}

export class RoomLabels {
  private readonly objects: CSS2DObject[];

  constructor(viewport: Viewport) {
    this.objects = [0, 1].map((side) => {
      const span = document.createElement("span");
      span.className = "cad-measure";
      span.dataset.roomLabel = side ? "right" : "left";
      span.addEventListener("pointerdown", (event) => event.stopPropagation());
      const o = new CSS2DObject(span);
      o.visible = false;
      viewport.scene.add(o);
      return o;
    });
  }

  show(labels: readonly (RoomLabel | null)[]): void {
    this.objects.forEach((o, k) => {
      const label = labels[k];
      const span = o.element as HTMLElement;
      o.visible = !!label;
      if (!label) return;
      o.position.copy(new THREE.Vector3(...label.at));
      span.textContent = label.text;
      span.style.pointerEvents = label.click ? "auto" : "none";
      span.style.cursor = label.click ? "pointer" : "";
      span.title = label.click ? "Cliquer pour taper la place libre de ce côté : le caisson glisse d'autant" : "";
      span.onclick = label.click ? (event) => (event.stopPropagation(), label.click!(event)) : null;
    });
  }

  hide(): void {
    this.show([]);
  }
}
