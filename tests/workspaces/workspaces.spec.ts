import { test, expect } from '@playwright/test';

const WORKSPACE_IDS = [
  'import',
  'geometry',
  'vector',
  'pattern',
  'artwork',
  'ai-design',
  'studio-3d',
  'sewing',
  'simulation',
  'blender',
  'production'
];

test.describe('All 11 Workspaces & Viewport Controls', () => {
  test('switches through all 11 workspaces without console errors', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', msg => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', err => errors.push(err.message));

    await page.goto('/');
    for (const id of WORKSPACE_IDS) {
      await page.getByTestId(`nav-step-${id}`).click();
      await expect(page.getByTestId(`nav-step-${id}`)).toBeVisible();
    }
    expect(errors).toEqual([]);
  });

  test('changes viewport layout (single, dual, quad) and display modes', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('viewport-layout-dual').click();
    await expect(page.getByTestId('viewport-cell-1')).toBeVisible();

    await page.getByTestId('viewport-layout-quad').click();
    await expect(page.getByTestId('viewport-cell-3')).toBeVisible();

    await page.getByTestId('select-viewport-mode-0').selectOption('mask');
    await expect(page.getByTestId('select-viewport-mode-0')).toHaveValue('mask');

    await page.getByTestId('viewport-layout-single').click();
    await expect(page.getByTestId('viewport-cell-1')).toHaveCount(0);
  });

  test('toggles zoom controls and canvas expansion cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('btn-zoom-in').click();
    await expect(page.getByTestId('zoom-level')).toHaveText('120%');
    await page.getByTestId('btn-zoom-fit').click();
    await expect(page.getByTestId('zoom-level')).toHaveText('100%');

    await page.getByTestId('btn-expand-canvas').click();
    await expect(page.getByTestId('input-project-name')).toHaveCount(0);
    await page.getByTestId('btn-expand-canvas').click();
    await expect(page.getByTestId('input-project-name')).toBeVisible();
  });
});
