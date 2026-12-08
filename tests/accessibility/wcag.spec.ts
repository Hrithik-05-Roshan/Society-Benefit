import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const WCAG_TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

test.describe('WCAG 2.2 AA Accessibility Verification', () => {
  test.setTimeout(90_000);
  test('has zero axe-core violations across landing, workspace, results, confirmation dialog, and 404', async ({
    page,
  }) => {
    await page.goto('/');
    const landingScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(landingScan.violations).toEqual([]);

    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /Skip to main content/i });
    await expect(skipLink).toBeFocused();

    await page.goto('/app');
    const workspaceScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(workspaceScan.violations).toEqual([]);

    await page.getByRole('button', { name: /48-Hour Utility Shutoff/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();
    await expect(page.getByText(/Policy-Filtered Action Plan/i)).toBeVisible({ timeout: 15_000 });

    const resultsScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(resultsScan.violations).toEqual([]);

    await page.getByRole('button', { name: /Confirm & Export Brief/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const modalScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(modalScan.violations).toEqual([]);

    await page.goto('/nonexistent-a11y-page');
    const notFoundScan = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
    expect(notFoundScan.violations).toEqual([]);
  });
});
