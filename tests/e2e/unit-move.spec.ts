/** Déplacer un caisson en Répartition dans la 3D : place libre écrite et tapée, flèches du clavier, échange avec un voisin par le glisser. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const click = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("caissons en Répartition : la place libre dans la 3D, tapée ; les flèches ; l'échange au glisser", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-deplacer-caisson");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  const add = tool.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await tool.locator("[data-run-as-caissons]").check();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  await tool.locator('[data-add="base-bas-1-porte-400"]').click();
  const strip = tool.locator('[data-run-strip="A"]');
  const held = strip.locator("[data-held]");
  await expect(held).toHaveCount(2, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  await tool.locator("[data-run-close]").click();
  await page.waitForTimeout(1500);
  const order = async () => (await held.evaluateAll((all) => all.map((g) => g.getAttribute("data-held"))));

  // The second caisson (40) chosen in the 3D, by its folder in the navigator.
  const folder = page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 400/ }).first();
  await folder.click();
  const right = page.locator('[data-room-label="right"]');
  await expect(right).toBeVisible({ timeout: 20_000 });
  const cm = async () => Number((await right.textContent())!.replace(/[^\d,.]/g, "").replace(",", "."));
  const unit = (await right.textContent())!.includes("mm") ? 10 : 1;
  const before = (await cm()) / unit;
  expect(before).toBeGreaterThan(100);
  // Typed: 50 left on its right, it slides that far.
  await right.click();
  const typed = page.locator("[data-dim-editor]");
  // An AZERTY keyboard without Maj: the keys ( and à of the digit row type 5 and 0.
  await typed.evaluate((f: HTMLInputElement) => {
    f.value = "";
    for (const [key, code] of [["(", "Digit5"], ["à", "Digit0"]]) f.dispatchEvent(new KeyboardEvent("keydown", { key, code, bubbles: true, cancelable: true }));
  });
  await expect(typed).toHaveValue("50");
  await typed.fill(String(50 * unit));
  await typed.press("Enter");
  await expect.poll(async () => Math.round((await cm()) / unit), { timeout: 20_000 }).toBe(50);
  // The arrow (Maj: 10 cm), the way it points on the screen: the room on the right changes by 10.
  await page.locator("canvas.cad-view").hover();
  await page.keyboard.press("Shift+ArrowLeft");
  await expect.poll(async () => Math.abs(Math.round((await cm()) / unit) - 50), { timeout: 20_000 }).toBe(10);

  // Its grip dragged to the left, over the other caisson: « Échanger », let go, their places swapped.
  const first = await order();
  const bar = page.locator("[data-cabinet-bar]");
  const box = (await bar.getByText(/✥/).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  let swapping = false;
  for (let dx = 10; dx < 900 && !swapping; dx += 10) {
    await page.mouse.move(box.x + box.width / 2 - dx, box.y + box.height / 2);
    swapping = /Échanger/.test((await bar.textContent()) ?? "");
    if (!swapping) {
      await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2);
      swapping = /Échanger/.test((await bar.textContent()) ?? "");
    }
  }
  expect(swapping).toBe(true);
  await page.mouse.up();
  await page.waitForTimeout(3000);
  await click(page, '[data-workshop="kitchen-plan"]');
  await tool.locator('[data-open-run="A"]').click();
  await expect.poll(order, { timeout: 30_000 }).toEqual([...first].reverse());

  // Both chosen together (Maj on the second): the room on the group's right typed 10 cm less, the two go 10 cm right as one.
  await tool.locator("[data-run-close]").click();
  await page.waitForTimeout(1500);
  await page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 600/ }).first().click();
  await page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 400/ }).first().click({ modifiers: ["Shift"] });
  const groupRight = page.locator('[data-group-room-label="right"]');
  await expect(groupRight).toBeVisible({ timeout: 20_000 });
  await expect(right).toBeHidden();
  const value = async (l: typeof right) => Math.round(Number((await l.textContent())!.replace(/[^\d,.]/g, "").replace(",", ".")) / unit);
  const rightBefore = await value(groupRight);
  await groupRight.click();
  await typed.fill(String((rightBefore - 10) * unit));
  await typed.press("Enter");
  const groupLeft = page.locator('[data-group-room-label="left"]');
  await expect(groupLeft).toBeVisible({ timeout: 20_000 });
  expect(await value(groupLeft)).toBe(10);
  await expect.poll(() => value(groupRight), { timeout: 20_000 }).toBe(rightBefore - 10);
  expect(errors).toEqual([]);
});

test("un caisson en Répartition pris par lui-même dans la vue : il suit le pointeur, posé au lâcher", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-prendre-caisson");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  const add = tool.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await tool.locator("[data-run-as-caissons]").check();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  await expect(tool.locator('[data-run-strip="A"] [data-held]')).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  await tool.locator("[data-run-close]").click();
  await page.waitForTimeout(1500);
  await page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 600/ }).first().click();
  const right = page.locator('[data-room-label="right"]');
  await expect(right).toBeVisible({ timeout: 20_000 });
  const start = await right.textContent();
  // Pressed on the caisson (just left of the room written on its right), carried 40 px to the right, let go.
  let moved = false;
  let carried = false;
  for (let k = 2; k < 30 && !moved; k++) {
    const label = (await right.boundingBox())!;
    const x = label.x - k * 15, y = label.y + label.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 20, y);
    await page.mouse.move(x + 40, y);
    // Carried: the pointer is the cross of « Déplacer », wherever it is.
    carried ||= await page.evaluate(() => document.documentElement.dataset.carrying === "move");
    await page.mouse.up();
    await page.waitForTimeout(800);
    moved = (await right.textContent()) !== start;
  }
  expect(moved).toBe(true);
  expect(carried).toBe(true);
  // A click on ↔: its width typed in its place (60 → 65 cm), the room beside it takes the difference.
  const cm = async () => Number((await right.textContent())!.replace(/[^\d,.]/g, "").replace(",", "."));
  const unit = (await right.textContent())!.includes("mm") ? 10 : 1;
  const room = (await cm()) / unit;
  await page.locator("[data-cabinet-bar]").getByText("↔").click();
  const typed = page.locator("[data-dim-editor]");
  await expect(typed).toBeVisible();
  await typed.fill(String(65 * unit));
  await typed.press("Enter");
  await expect.poll(async () => Math.round(Math.abs((await cm()) / unit - room)), { timeout: 20_000 }).toBe(5);
  expect(await page.evaluate(() => document.documentElement.dataset.carrying)).toBeUndefined();
  // Its width, height and depth written in the bar; the depth clicked and typed (50 cm): the caisson is made to it.
  const dims = page.locator("[data-cabinet-bar] .cad-driver");
  await expect(dims).toHaveText([/^L 65/, /^H /, /^P /]);
  await dims.filter({ hasText: /^P / }).click();
  const depth = page.locator("[data-cabinet-bar] .cad-driver input");
  await depth.fill(String(50 * unit));
  await depth.press("Enter");
  await expect(dims.filter({ hasText: /^P / })).toHaveText(/^P 50/, { timeout: 20_000 });
  // 0 typed for the room on its right: none left, it goes against the end of the run.
  await right.click();
  await typed.fill("0");
  await typed.press("Enter");
  await expect(typed).toHaveCount(0);
  await expect(right).toBeHidden({ timeout: 20_000 });
  await expect(page.locator('[data-room-label="left"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("la barre d'un caisson en Répartition : son nom se tape ; Dupliquer, Cacher, Isoler, Supprimer", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  const api = await newProject(page, "zz-test-barre-caisson");
  await click(page, '[data-ribbon-tab="kitchen"]');
  await click(page, '[data-workshop="kitchen-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de cuisine" });
  await tool.getByRole("button", { name: "Droite (I)", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await tool.locator('[data-open-run="A"]').click();
  const add = tool.locator('[data-fold="add"]');
  if ((await add.getAttribute("aria-expanded")) !== "true") await add.click();
  await tool.locator("[data-run-as-caissons]").check();
  await tool.locator('[data-add="base-bas-1-porte-600"]').click();
  await expect(tool.locator('[data-run-strip="A"] [data-held]')).toHaveCount(1, { timeout: 60_000 });
  await page.waitForTimeout(2500);
  await tool.locator("[data-run-close]").click();
  await page.waitForTimeout(1500);
  await page.locator('[data-head^="group:"]').filter({ hasText: /Bas 1 porte 600/ }).first().click();
  const bar = page.locator("[data-cabinet-bar]");
  // Its name clicked and typed.
  await bar.locator("[data-cabinet-name]").click();
  await page.locator("[data-cabinet-rename]").fill("Mon bas");
  await page.locator("[data-cabinet-rename]").press("Enter");
  await expect(bar.locator("[data-cabinet-name]")).toHaveText("Mon bas");
  const folders = page.locator('[data-head^="group:"]').filter({ hasText: /Mon bas/ });
  await expect(folders).toHaveCount(1);
  // Duplicated with its inside, just after it.
  await bar.getByText("⧉ Dupliquer").click();
  await expect(page.getByText(/« Mon bas » dupliqué juste après lui/).first()).toBeVisible({ timeout: 60_000 });
  await expect(folders).toHaveCount(2, { timeout: 30_000 });
  // Isolated, then all shown again.
  await folders.first().click();
  await bar.getByText("Isoler", { exact: true }).click();
  await expect(page.locator("[data-zone-isolated]")).toBeVisible();
  await page.locator("[data-zone-isolated]").getByRole("button", { name: "Tout montrer" }).click();
  // Hidden: its pieces among the project's hidden bodies.
  await folders.first().click();
  await bar.getByText("Cacher", { exact: true }).click();
  await page.keyboard.press("Control+s");
  await expect(page.locator('[data-ref="status-save"]')).toHaveText("Enregistré", { timeout: 30_000 });
  const hidden = await page.evaluate(async (url) => ((await (await fetch(url, { headers: { Accept: "application/json" } })).json()).document.hiddenBodies ?? []).length, api);
  expect(hidden).toBeGreaterThan(0);
  // The copy deleted from its bar: one left.
  await folders.last().click();
  await bar.getByText("✕ Supprimer").click();
  await expect(folders).toHaveCount(1, { timeout: 30_000 });
  expect(errors).toEqual([]);
});
