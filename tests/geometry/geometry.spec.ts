import { test, expect } from '@playwright/test';

test.describe('Geometry Studio CAD Verification & Undo/Redo', () => {
  test('selects region, switches tool, verifies boundary, and supports undo/redo', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-step-geometry').click();

    await page.getByTestId('region-item-R02').click();
    await page.getByTestId('tool-btn-direct-select').click();
    await page.getByTestId('btn-verify-region').click();
    await expect(page.getByTestId('btn-verify-region')).toContainText('Unverify');

    await page.getByTestId('btn-add-region').click();
    await expect(page.getByTestId('btn-undo')).toBeEnabled();
    await page.getByTestId('btn-undo').click();
    await expect(page.getByTestId('btn-redo')).toBeEnabled();
    await page.getByTestId('btn-redo').click();
  });
});
