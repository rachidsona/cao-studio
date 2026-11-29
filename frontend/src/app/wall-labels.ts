/**
 * Le nom des murs de la pièce dans la 3D : « Mur A », « Mur B »… au-dessus du milieu de chacun, comme le Plan de
 * cuisine les nomme. Refaits quand les corps changent ; un mur caché (Isoler, « Voir mur B isolé ») ou ôté de la vue
 * pour voir dedans (app/wall-cutaway.ts) cache le sien. Un clic sur le nom sélectionne le mur, comme un clic sur lui.
 */
import * as THREE from "three";
import { CSS2DObject } from "three/examples/jsm/renderers/CSS2DRenderer.js";
import { bodyInfo } from "../document/materials";
import { bodyLabel } from "../document/operations";
import type { Viewport } from "../viewport/viewport";
import type { Editor } from "./editor";

/** A wall of the room: a body of the room named « Mur … ». */
export const isWall = (name: string, room: boolean): boolean => room && /^Mur\b/.test(name);

export function bindWallLabels(viewport: Viewport, editor: Editor): void {
  const group = new THREE.Group();
  viewport.scene.add(group);
  const labels = new Map<string, CSS2DObject>();
  const hidden = new Set<string>();
  let cut: ReadonlySet<string> = new Set();
  const show = () => {
    for (const [id, label] of labels) label.visible = !hidden.has(id) && !cut.has(id);
  };
  const refresh = () => {
    for (const label of labels.values()) {
      label.element.remove();
      group.remove(label);
    }
    labels.clear();
    for (const mesh of viewport.modelBodies) {
      const name = bodyLabel(editor.doc, mesh.bodyId).trim();
      if (!isWall(name, !!bodyInfo(editor.doc, mesh.bodyId).room)) continue;
      const box = new THREE.Box3();
      for (let i = 0; i < mesh.vertices.length; i += 3) box.expandByPoint(new THREE.Vector3(mesh.vertices[i], mesh.vertices[i + 1], mesh.vertices[i + 2]));
      if (box.isEmpty()) continue;
      // In the pill of the dimensions, as they are drawn in the view (app.css); clicked, its wall is selected.
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = "cad-pill-dim pointer-events-auto select-none";
      chip.textContent = name;
      chip.title = `Sélectionner « ${name} »`;
      chip.dataset.wallLabel = mesh.bodyId;
      const id = mesh.bodyId;
      chip.addEventListener("pointerdown", (event) => event.stopPropagation());
      chip.addEventListener("click", () => viewport.selectBody(id));
      const label = new CSS2DObject(chip);
      const middle = box.getCenter(new THREE.Vector3());
      // Just above its top, in its middle.
      label.position.set(middle.x, middle.y, box.max.z + 80);
      group.add(label);
      labels.set(mesh.bodyId, label);
    }
    show();
    viewport.invalidate();
  };
  const set = viewport.setBodies.bind(viewport);
  viewport.setBodies = (meshes) => {
    set(meshes);
    refresh();
  };
  const visible = viewport.setBodyVisible.bind(viewport);
  viewport.setBodyVisible = (bodyId, shown) => {
    visible(bodyId, shown);
    if (shown) hidden.delete(bodyId);
    else hidden.add(bodyId);
    show();
  };
  const cutaway = viewport.setCutaway.bind(viewport);
  viewport.setCutaway = (ids) => {
    cutaway(ids);
    cut = new Set(ids);
    show();
  };
}
