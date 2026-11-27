import { expect, test } from '@playwright/test';

test.describe('CivicBridge End-to-End Triage Journey', () => {
  test('processes synthetic caregiver emergency scenario from intake to verified plan and confirmation dialog', async ({
    page,
  }) => {
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'CivicBridge' })).toBeVisible();

    // Load synthetic scenario
    await page.getByRole('button', { name: /Caregiver Medication & Symptom Note/i }).click();
    await expect(page.getByText(/Immediate Emergency Warning Detected/i)).toBeVisible();

    // Submit for structured extraction and deterministic verification
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByText(/CRITICAL — IMMEDIATE ESCALATION/i)).toBeVisible();
    await expect(page.getByText(/Immediate Safety Escalation Recommended/i)).toBeVisible();
    await expect(page.getByText(/Anticoagulant \+ NSAID co-use/i)).toBeVisible();

    // Test epistemic filter buttons
    await page.getByRole('button', { name: 'AI Inferences' }).click();
    await expect(page.getByText(/Primary intent inferred:/i)).toBeVisible();

    // Confirm a human-review checkpoint and open export dialog
    await page.getByRole('checkbox').first().check();
    await page.getByRole('button', { name: /Confirm & Export Brief/i }).click();
    await expect(page.getByRole('dialog')).toBeVisible();

    // Escape closes dialog cleanly
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });

  test('processes weather and downed-wire hazard scenario cleanly', async ({ page }) => {
    await page.goto('/');

    await page.getByRole('button', { name: /Flooded Road & Downed Power Line/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByText(/Stay at least 35 feet/i).first()).toBeVisible();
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

    await page.goto('/');
    await page.getByRole('button', { name: /48-Hour Utility Shutoff/i }).click();
    await page.getByRole('button', { name: /Analyze & Verify Actions/i }).click();

    await expect(page.getByRole('alert')).toContainText('Temporary AI outage');
    await page.getByRole('button', { name: /Retry Verification/i }).click();
    await expect(page.getByText(/Policy-Filtered Action Plan/i)).toBeVisible();
  });
});
