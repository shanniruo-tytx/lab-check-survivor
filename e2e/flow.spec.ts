import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

function playState(page: import('@playwright/test').Page) {
  return page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: {
        elapsed: number;
        paused: boolean;
        dead: boolean;
        spirit: number;
        skills: string[];
        pendingChoices: string[];
      };
      debugAdvance: (sec: number) => void;
    };
    return s.debugState;
  });
}

test('阶段四：30秒弹出三选一，数字键选择后恢复并生效', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=7');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
    s.debugAdvance(31);
  });
  const paused = await playState(page);
  expect(paused.paused).toBe(true);
  expect(paused.pendingChoices.length).toBe(3);
  const frozen = paused.elapsed;
  await page.waitForTimeout(400);
  expect((await playState(page)).elapsed).toBeCloseTo(frozen, 3);

  await page.keyboard.press('Digit1');
  const resumed = await playState(page);
  expect(resumed.paused).toBe(false);
  expect(resumed.skills.length).toBe(1);
  expect(resumed.skills[0]).toBe(paused.pendingChoices[0]);
  expect(errors).toEqual([]);
});
