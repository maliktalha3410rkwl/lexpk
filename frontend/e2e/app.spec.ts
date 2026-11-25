import { expect, test } from "@playwright/test";

test("sign up, generate residential rental agreement in Urdu, and export PDF", async ({ page }) => {
  const email = `e2e_${Date.now()}@example.pk`;

  await page.goto("/auth");
  await page.getByText(/Sign up/i).click();
  await page.getByLabel(/Full name/i).fill("Sanaullah Khan");
  await page.getByLabel(/Email address/i).fill(email);
  await page.getByLabel(/Password/i).fill("StrongPass123!");
  await page.getByRole("button", { name: /Start Drafting Free/i }).click();

  await expect(page).toHaveURL(/\/app/);

  await page.goto("/app/builder/residential-rental-agreement");
  await page.getByRole("button", { name: "اردو" }).click();

  await page.getByRole("button", { name: /Save Draft/i }).click();
  await expect(page.getByRole("button", { name: /PDF/i })).toBeVisible();

  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: /PDF/i }).click(),
  ]);
  expect(download.suggestedFilename()).toContain("residential-rental-agreement.pdf");
});
