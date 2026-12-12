import { expect, test } from '@playwright/test';

test.describe('CivicBridge End-to-End Editorial Landing & Triage Journey', () => {
  test('renders landing hero, keyboard feature switcher, and navigates cleanly into /app', async ({ page }) => {
    const consoleErrors: string[] = [];
    page.on('pageerror', (err) => consoleErrors.push(err.message));

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Turn messy urgent situations/i);

    const tabs = page.getByRole('tab');
    await expect(tabs).toHaveCount(4);
    await tabs.first().focus();
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(1)).toHaveAttribute('aria-selected', 'true');

    await page
      .getByRole('link', { name: /Open Triage Command/i })
      .first()
      .click();
    await expect(page).toHaveURL(/\/app$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: /CivicBridge Triage Command/i })).toBeVisible({ timeout: 20_000 });
    expect(consoleErrors).toEqual([]);
  });

  test('processes synthetic caregiver emergency scenario from intake to verified plan, views, and dialog', async ({
    page,
  }) => {
    await page.goto('/app');

    await page.getByRole('button', { name: /Caregiver Medication & Symptom Note/i }).click();
    await expect(page.getByText(/Immediate Emergency Warning Detected/i)).toBeVisible();

    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByText(/CRITICAL — IMMEDIATE ESCALATION/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/Immediate Safety Escalation Recommended/i)).toBeVisible();
    await expect(page.getByText('Anticoagulant + NSAID co-use', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: /View as data table/i }).click();
    await expect(page.getByRole('table')).toBeVisible();
    await page.getByRole('button', { name: /View as visual chart/i }).click();

    await page.getByRole('button', { name: 'AI Inferences' }).click();
    await expect(page.getByText(/Primary intent inferred:/i)).toBeVisible();

    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: /Confirm & Export Brief/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();

    // Navigate shared workspace sidebar tabs preserving verified evidence state
    const openMenuBtn = page.getByRole('button', { name: /Open workspace navigation menu/i });
    if (await openMenuBtn.isVisible()) {
      await openMenuBtn.click();
    }
    await page.getByRole('link', { name: 'Evidence Ledger' }).click();
    await expect(page).toHaveURL(/\/app\/evidence$/, { timeout: 20_000 });
    await expect(page.getByRole('table')).toBeVisible({ timeout: 15_000 });

    if (await openMenuBtn.isVisible()) {
      await openMenuBtn.click();
    }
    await page.getByRole('link', { name: 'Safety Rules' }).click();
    await expect(page).toHaveURL(/\/app\/rules$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: /Deterministic Safety Policy Engine/i })).toBeVisible({
      timeout: 15_000,
    });
  });

  test('processes weather and downed-wire hazard scenario cleanly', async ({ page }) => {
    await page.goto('/app');

    await page.getByRole('button', { name: /Flooded Road & Downed Power Line/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByText(/Stay at least 35 feet/i).first()).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/Independent Verification Evidence/i)).toBeVisible();
  });

  test('recovers cleanly from transient server failure via Retry Verification', async ({ page }) => {
    let attempts = 0;
    await page.route('**/api/triage', async (route) => {
      attempts += 1;
      if (attempts === 1) {
        await route.fulfill({
          status: 503,
          contentType: 'application/json',
          body: JSON.stringify({
            error: {
              code: 'EXTERNAL_SERVICE_ERROR',
              message: 'Temporary AI outage',
              recoveryGuidance: 'Retry shortly.',
              retryable: true,
              requestId: 'e2e-err-1',
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto('/app');
    await page.getByRole('button', { name: /48-Hour Utility Shutoff/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByRole('alert').filter({ hasText: 'Temporary AI outage' })).toBeVisible();
    await page.getByRole('button', { name: /Retry Verification/i }).click();
    await expect(page.getByText(/Policy-Filtered Action Plan/i)).toBeVisible({ timeout: 15_000 });
  });

  test('renders branded 404 route and maintains zero horizontal overflow across 1440, 1024, 768, 375, and 320px', async ({
    page,
  }) => {
    for (const width of [1440, 1024, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 812 });
      await page.goto('/app');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
      expect(overflow, `Overflow detected at viewport width ${String(width)}`).toBe(false);
    }

    await page.setViewportSize({ width: 375, height: 812 });
    await page.getByRole('button', { name: /Open workspace navigation menu/i }).click();
    await expect(page.getByRole('button', { name: /Close navigation drawer/i })).toBeVisible();
    await page.keyboard.press('Escape');

    const res404 = await page.goto('/nonexistent-civicbridge-route');
    expect(res404?.status()).toBe(404);
    await expect(page.getByText('404')).toBeVisible();
    await expect(page.getByRole('link', { name: /Return Home/i })).toBeVisible();
  });

  test('captures browser live GPS coordinates into the location input field when permitted', async ({
    context,
    page,
  }) => {
    await context.grantPermissions(['geolocation']);
    await context.setGeolocation({ latitude: 30.2672, longitude: -97.7431 });
    await page.goto('/app');

    await page.getByRole('button', { name: /Use Live Location/i }).click();
    await expect(page.getByLabel(/City \/ State or Live Coordinates/i)).toHaveValue('30.2672, -97.7431');
    await expect(page.getByText(/Live coordinates captured \(30\.2672, -97\.7431\)/i)).toBeVisible();
  });
});
