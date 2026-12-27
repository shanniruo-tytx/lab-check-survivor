import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

test('吃补给与受击显示对应幽默台词气泡', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=19');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');

  const reactionText = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugReactionText: string };
    return s.debugReactionText;
  });

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugSpawnPickup: (kind: 'haste') => void;
    };
    s.debugSpawnPickup('haste');
  });
  const pickupQuote = await reactionText();
  expect(pickupQuote).toContain('我 · 冰美式：「');
  expect(pickupQuote.length).toBeGreaterThan(16);

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugForceHit: (id: 'deadline') => void;
    };
    s.debugForceHit('deadline');
  });
  const hitQuote = await reactionText();
  expect(hitQuote).toContain('导师 · DDL 倒计时：「');
  expect(hitQuote.length).toBeGreaterThan(20);
  expect(errors).toEqual([]);
});
