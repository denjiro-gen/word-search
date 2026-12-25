import { test, expect } from '@playwright/test';

const VIEWPORTS = [
  { width: 360, height: 740 },
  { width: 390, height: 844 },
  { width: 430, height: 932 },
  { width: 768, height: 1024 },
  { width: 1024, height: 768 },
  { width: 1366, height: 768 },
  { width: 1920, height: 1080 },
];

test('loads landing page, navigates to dashboard, starts a game, and uses hint/pause', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /WordHunt 3D/i })).toBeVisible();

  await page.getByRole('button', { name: /Open Dashboard/i }).click();
  await expect(page.getByTestId('dashboard-play-btn')).toBeVisible();

  await page.getByTestId('difficulty-option-easy').click();
  await page.getByTestId('category-option-animals').click();
  await page.getByTestId('dashboard-play-btn').click();

  await expect(page.getByTestId('game-timer')).toBeVisible();
  await expect(page.getByTestId('game-score')).toBeVisible();

  // Trigger hint
  await page.getByTestId('hint-button').click();
  await expect(page.getByTestId('game-feedback')).toContainText(/Hint:/i);

  // Pause & resume
  await page.getByTestId('pause-button').click();
  const pauseDialog = page.getByRole('dialog', { name: /Game paused/i });
  await expect(pauseDialog).toBeVisible();
  await pauseDialog.getByRole('button', { name: /Resume Game/i }).click();
  await expect(pauseDialog).toBeHidden();
});

test('has no horizontal overflow across responsive breakpoints', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: /Play Now/i }).first().click();

  for (const vp of VIEWPORTS) {
    await page.setViewportSize(vp);
    await page.waitForTimeout(100);
    const hasOverflow = await page.evaluate(() => {
      return document.documentElement.scrollWidth > window.innerWidth + 2;
    });
    expect(hasOverflow, `Horizontal overflow detected at ${vp.width}x${vp.height}`).toBe(false);
  }
});
