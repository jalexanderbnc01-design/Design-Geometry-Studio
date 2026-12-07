import { test, expect } from '@playwright/test';

test.describe('AI Control Panel & Workflow Recorder', () => {
  test('opens collapsible AI Control Panel, searches Control Registry, and hides cleanly', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('btn-toggle-ai-control').click();
    await expect(page.getByTestId('ai-control-panel')).toBeVisible();

    await page.getByTestId('ai-tab-registry').click();
    await page.getByTestId('ai-registry-search').fill('tpl.cannyLow');
    await expect(page.getByTestId('ai-control-panel')).toContainText('ctrl-tpl.cannyLow');

    await page.getByTestId('ai-tab-workflows').click();
    await page.getByTestId('select-workflow-preset').selectOption('wf-template-scan');
    await page.getByTestId('btn-wf-play').click();

    await page.getByTestId('btn-hide-ai-control').click();
    await expect(page.getByTestId('ai-control-panel')).toHaveCount(0);
  });
});
