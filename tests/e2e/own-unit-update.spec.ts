/** « Mes meubles » : décrit de nouveau sous le même nom, le meuble est mis à jour (v2) au lieu d'être doublé. */
import { expect, test } from "@playwright/test";
import { newProject } from "./helpers";

test("Mes meubles : le même nom met à jour le meuble au lieu de le doubler", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1400, height: 900 });
  await newProject(page, "zz-test-mes-meubles");
  await page.getByRole("tab", { name: "Cuisine", exact: true }).click();
  await page.evaluate(() => document.querySelector<HTMLElement>('[data-workshop="kitchen-units"]')?.click());
  await page.getByRole("tablist", { name: "Familles de meubles" }).getByRole("tab").filter({ hasText: "Mes meubles" }).click();
  const mine = page.locator("[data-my-units]");
  const describe = async (width: string) => {
    await mine.getByRole("button", { name: /Décrire un nouveau meuble/ }).click();
    await mine.getByLabel("Nom du meuble").fill("Bas poubelle");
    const field = mine.getByLabel("Largeur", { exact: true });
    await field.fill(width);
    await field.dispatchEvent("change");
    await mine.getByRole("button", { name: "Ajouter à ma liste" }).click();
  };
  await describe("45");
  await expect(mine.locator("[data-own-unit]")).toHaveCount(1);
  await describe("50");
  await expect(page.getByText(/mis à jour dans vos meubles \(version 2\)/)).toBeVisible();
  await expect(mine.locator("[data-own-unit]")).toHaveCount(1);
  await expect(mine.locator("[data-own-unit]")).toContainText(/Bas poubelle · v2 · 50/);
  expect(errors).toEqual([]);
});
