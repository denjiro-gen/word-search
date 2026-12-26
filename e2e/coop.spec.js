import { test, expect } from '@playwright/test';

test.describe('2-Player Cooperative Mode', () => {
  test('connects two players into the same room, starts shared game, exchanges chat, and syncs hints', async ({
    browser,
  }) => {
    const context1 = await browser.newContext();
    const context2 = await browser.newContext();
    const page1 = await context1.newPage();
    const page2 = await context2.newPage();

    try {
      // Both open the app and click Play Together
      await page1.goto('/');
      await page1.getByTestId('landing-play-together-btn').click();
      await expect(page1.getByTestId('create-room-btn')).toBeEnabled();

      // Player 1 creates an Easy Animals room
      await page1.getByTestId('coop-player-name').fill('Alex');
      await page1.locator('#coop-difficulty').selectOption('easy');
      await page1.locator('#coop-category').selectOption('animals');
      await page1.getByTestId('create-room-btn').click();

      const roomCodeEl = page1.getByTestId('room-code-display');
      await expect(roomCodeEl).toBeVisible();
      const roomCode = (await roomCodeEl.textContent()).trim();
      expect(roomCode).toMatch(/^[A-Z0-9]{6}$/);

      // Player 2 joins with that room code
      await page2.goto('/');
      await page2.getByTestId('landing-play-together-btn').click();
      await expect(page2.getByTestId('join-code-input')).toBeVisible();
      await page2.getByTestId('coop-player-name').fill('Sam');
      await page2.getByTestId('join-code-input').fill(roomCode);
      await page2.getByTestId('join-room-btn').click();

      // Both see 2/2 players in waiting room
      await expect(page1.getByTestId('coop-start-btn')).toBeEnabled();
      await expect(page2.getByTestId('coop-start-btn')).toBeEnabled();

      // Player 1 starts the shared game
      await page1.getByTestId('coop-start-btn').click();
      await expect(page1.getByTestId('coop-progress')).toContainText('0/12');
      await expect(page2.getByTestId('coop-progress')).toContainText('0/12');

      // Player 2 sends a chat message -> arrives on Player 1
      await page2.getByTestId('coop-chat-input').fill('Let us find them all!');
      await page2.getByTestId('coop-chat-send').click();
      await expect(page1.getByTestId('coop-chat-messages')).toContainText('Let us find them all!');

      // Player 1 activates a shared team hint -> visible on Player 2
      await page1.getByTestId('hint-button').click();
      await expect(page2.getByTestId('coop-feedback')).toContainText(/Team hint:/i);
    } finally {
      await context1.close();
      await context2.close();
    }
  });
});
