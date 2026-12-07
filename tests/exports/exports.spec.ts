import { test, expect } from '@playwright/test';

test.describe('Production Studio & Exports', () => {
  test('triggers SVG and PNG mask downloads from Production Studio', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('nav-step-production').click();

    const [svgDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-export-svg').click()
    ]);
    expect(svgDownload.suggestedFilename()).toContain('.svg');

    const [maskDownload] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('btn-export-mask-all').click()
    ]);
    expect(maskDownload.suggestedFilename()).toContain('.png');
  });
});
