/** « Cotes de l'élément » : l'élément choisi coté dans la 3D comme une mise en plan, largeur, profondeur, hauteur. */
import { expect, test } from "@playwright/test";
import { newProject } from "./helpers";

test("cotes de l'élément : le meuble choisi a ses trois cotes hors tout, la largeur tapée, effacées au second clic", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-cotes-element");
  await page.getByRole("tab", { name: "Cuisine", exact: true }).click();
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-workshop="kitchen-units"]')?.click());
  await page.locator('[data-unit="base-bas-evier-800"]').click();
  await expect(page.getByText(/ajouté avec ses façades/)).toBeVisible({ timeout: 30_000 });
  const button = page.locator("[data-element-dims]");
  await button.click();
  await expect(button).toHaveAttribute("aria-pressed", "true");
  const dims = page.locator("[data-element-dim]");
  await expect(dims).toHaveCount(3, { timeout: 10_000 });
  await expect(page.locator('[data-element-dim="width"]')).toHaveText(/^80(,0)? cm$|^800 mm$/);
  await expect(page.locator('[data-element-dim="height"]')).toBeVisible();
  await expect(page.locator('[data-element-dim="depth"]')).toBeVisible();
  // Its width clicked and typed: the cabinet takes it, its dimension says it.
  await page.locator('[data-element-dim="width"]').click();
  const typed = page.locator("[data-dim-editor]");
  await typed.fill("90 cm");
  await typed.press("Enter");
  await expect(page.locator('[data-element-dim="width"]')).toHaveText(/^90(,0)? cm$|^900 mm$/, { timeout: 20_000 });
  await button.click();
  await expect(dims).toHaveCount(0);
  expect(errors).toEqual([]);
});
