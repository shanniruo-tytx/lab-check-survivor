import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

async function enterPlay(page: import('@playwright/test').Page): Promise<void> {
  await page.goto('/?seed=42');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');
}

async function clickLogical(page: import('@playwright/test').Page, lx: number, ly: number): Promise<void> {
  const box = await page.locator('canvas').boundingBox();
  if (!box) throw new Error('canvas 不存在');
  await page.mouse.click(box.x + (lx / 1152) * box.width, box.y + (ly / 648) * box.height);
}

test('死亡弹出复活选项，免费体验复活后恢复精神与清弹且次数耗尽', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterPlay(page);

  const state = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { spirit: number; reviveLeft: number; reviveOffer: boolean; dead: boolean; elapsed: number };
      reviveOverlay?: unknown;
    };
    return { ...s.debugState, hasOverlay: Boolean(s.reviveOverlay) };
  });

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugForceReviveOffer: () => void };
    s.debugForceReviveOffer();
  });
  const offer = await state();
  expect(offer.reviveOffer).toBe(true);
  expect(offer.hasOverlay).toBe(true);
  expect(offer.spirit).toBe(0);

  // 等复活弹窗的交互按钮注册完成后再点（逻辑坐标 cx-140=436, y=463）
  await expect.poll(() => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      reviveOverlay?: { list: Array<{ text?: string; input?: unknown }> };
    };
    return (s.reviveOverlay?.list || []).some((o) => o.text === '免费体验复活' && o.input);
  })).toBe(true);
  await page.waitForTimeout(150); // 等待输入插件完成一帧 hitTest 列表刷新
  await clickLogical(page, 436, 463);
  await expect.poll(async () => (await state()).reviveOffer).toBe(false);
  const revived = await state();
  expect(revived.dead).toBe(false);
  expect(revived.spirit).toBeGreaterThan(0);
  expect(revived.reviveLeft).toBe(0);
  expect(revived.hasOverlay).toBe(false);
  expect(errors).toEqual([]);
});

test('刷新补给清弹并在玩家附近生成补给，每局最多 2 次', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await enterPlay(page);

  const state = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { refreshLeft: number; pickups: readonly unknown[]; projectiles: readonly unknown[] };
    };
    return s.debugState;
  });

  const before = await state();
  expect(before.refreshLeft).toBe(2);
  // 点击右下角刷新按钮（逻辑坐标 1062, 602）
  await clickLogical(page, 1062, 602);
  await expect.poll(async () => (await state()).refreshLeft).toBe(1);
  const after = await state();
  expect(after.pickups.length).toBeGreaterThanOrEqual(2);
  expect(after.projectiles.length).toBe(0);
  expect(errors).toEqual([]);
});
