/** Les aides du dressing : l'inventaire du client envoyé au plan, cacher portes et surmeubles, alertes, survol relié, copier-coller de niche au clavier. */
import { expect, test, type Page } from "@playwright/test";
import { newProject } from "./helpers";

const action = (page: Page, selector: string) => page.evaluate((s) => document.querySelector<HTMLElement>(s)?.click(), selector);

test("dressing : inventaire vers le plan, cacher, alertes, survol relié, Ctrl + C / Ctrl + V sur une niche", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-aides-dressing");
  await action(page, '[data-workshop="dressing-plan"]');
  const tool = page.getByRole("dialog", { name: "Plan de dressing" });
  await tool.getByRole("button", { name: "Droit", exact: true }).click();
  await tool.getByRole("button", { name: "Créer le plan" }).click();
  await expect(tool.getByRole("list", { name: "Zones du plan" })).toBeVisible();

  // The client's inventory sent to the plan: « Remplir selon les besoins » opens with it typed in.
  await action(page, '[data-workshop="inventory"]');
  const inventory = page.getByRole("dialog", { name: "Inventaire du client" });
  await inventory.getByRole("spinbutton", { name: "Chemises, chemisiers" }).fill("20");
  await inventory.getByRole("spinbutton", { name: "Tiroirs voulus (linge, accessoires)" }).fill("3");
  await inventory.locator("[data-inventory-send]").click();
  await expect(inventory).toHaveCount(0);
  await expect(tool.getByLabel("Penderie courte (m)")).toHaveValue("0,7");
  await expect(tool.getByLabel("Tiroirs", { exact: true })).toHaveValue("3");
  await tool.getByRole("button", { name: "Poser les modules" }).click();
  await expect(page.getByText(/Modules posés sur/).first()).toBeVisible();

  // Hide its doors, then show them again; « Alertes » ticked and unticked.
  const doors = tool.locator('[data-hide-row="doors"]');
  await doors.check();
  await doors.uncheck();
  await tool.locator("[data-dressing-alerts]").check();
  await expect(tool.locator("[data-dressing-alerts-count]")).toHaveText(/\(\d+\)/);
  await tool.locator("[data-dressing-alerts]").uncheck();

  // A panel of the zone under the pointer in the 3D: its zone ringed on the schema. Seen from the front, all of it.
  await action(page, '[data-action="view"][data-view="front"]');
  await action(page, '[data-action="fit"]');
  await page.waitForTimeout(1500);
  const view = (await page.locator("canvas.cad-view").boundingBox())!;
  const ringed = () => tool.locator("[data-zone-shape]").evaluateAll((all) => all.filter((n) => (n as SVGElement).style.filter).length);
  let found = 0;
  const points: [number, number][] = [];
  for (let i = 0; i < 120; i++) points.push([view.x + view.width * (0.08 + 0.07 * (i % 12)), view.y + view.height * (0.15 + 0.07 * Math.floor(i / 12))]);
  for (const [x, y] of points) {
    await page.mouse.move(x, y);
    await page.waitForTimeout(40);
    if ((found = await ringed())) break;
  }
  expect(found).toBeGreaterThan(0);

  // A furnished niche pointed at, Ctrl + C; another pointed at, Ctrl + V.
  const copied = page.getByText(/Niche copiée : pointez une autre niche/);
  let from = -1;
  for (let i = 0; i < points.length && from < 0; i++) {
    await page.mouse.move(points[i]![0], points[i]![1]);
    await page.keyboard.press("Control+c");
    if (await copied.count()) from = i;
  }
  expect(from).toBeGreaterThanOrEqual(0);
  const pasted = page.getByText(/Niche collée/);
  for (let i = points.length - 1; i >= 0 && !(await pasted.count()); i--) {
    await page.mouse.move(points[i]![0], points[i]![1]);
    await page.keyboard.press("Control+v");
  }
  await expect(pasted.first()).toBeVisible();
  expect(errors).toEqual([]);
});
