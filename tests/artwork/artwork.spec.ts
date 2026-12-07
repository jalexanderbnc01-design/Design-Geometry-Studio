import { test, expect } from '@playwright/test';

test.describe('Artwork Studio Multi-Layer Composition', () => {
  test('adds procedural sample artwork and vector typography layers', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-step-artwork').click();

    await page.getByTestId('btn-artwork-sample').click();
    await expect(page.getByTestId('btn-export-clipped-artwork')).toBeVisible();

    await page.getByTestId('btn-artwork-text').click();
    await page.getByTestId('toggle-show-art').uncheck();
    await expect(page.getByTestId('toggle-show-art')).not.toBeChecked();
  });
});
