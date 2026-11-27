import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

test.describe('WCAG 2.2 AA Accessibility Verification', () => {
  test('has zero automated axe-core violations on initial page, results view, and confirmation dialog', async ({
    page,
  }) => {
    await page.goto('/');

    // 1. Initial state
    const initialScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(initialScan.violations).toEqual([]);

    // 2. Keyboard focus test for skip link
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /Skip to main triage workspace/i });
    await expect(skipLink).toBeFocused();

    // 3. Submit scenario and check results state
    await page.getByRole('button', { name: /48-Hour Utility Shutoff/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();
    await expect(page.getByText(/Policy-Filtered Action Plan/i)).toBeVisible();

    const resultsScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(resultsScan.violations).toEqual([]);

    // 4. Open confirmation modal and scan
    await page.getByRole('button', { name: /Confirm & Export Brief/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    const modalScan = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(modalScan.violations).toEqual([]);
  });
});
