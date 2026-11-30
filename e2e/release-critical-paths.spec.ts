import { expect, test } from '@playwright/test';
test.beforeEach(async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Usuário').fill('admin');
  await page.getByLabel('Senha').fill('Admin@123');
  await page.getByRole('button', { name: 'Entrar' }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
});
test('admin accesses operational modules', async ({ page }) => {
  for (const path of [
    '/products',
    '/sales',
    '/purchases',
    '/analytics',
    '/reports',
    '/audit',
    '/users',
  ]) {
    await page.goto(path);
    await expect(page.locator('main')).toBeVisible();
    await expect(page).not.toHaveURL(/\/login$/);
  }
});
test('admin creates a seller', async ({ page, browserName }) => {
  await page.goto('/users');
  const suffix = `${browserName}-${Date.now()}`;
  await page.getByPlaceholder('Nome').fill('Vendedora E2E');
  await page.getByPlaceholder('Usuário').fill(`seller-${suffix}`);
  await page.getByPlaceholder('E-mail').fill(`${suffix}@example.invalid`);
  await page.getByPlaceholder(/Senha inicial/).fill('SenhaE2E@1234');
  await page.getByRole('button', { name: 'Criar usuário' }).click();
  await expect(page.getByRole('status')).toContainText('Usuário criado');
  await expect(page.getByText(`seller-${suffix}`)).toBeVisible();
});
