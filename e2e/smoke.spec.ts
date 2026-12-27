import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

test('阶段二：打开网页进入菜单、开始游戏、移动并产生弹幕', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=42');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Menu');

  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');

  const readPlay = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: {
        player: { x: number; y: number };
        projectiles: unknown[];
        telegraphs: unknown[];
      };
    };
    return s.debugState;
  });

  // 首帧纹理上传可能造成短暂卡顿，先等待渲染预热
  await page.waitForTimeout(900);
  const before = (await readPlay()).player.x;
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(1200);
  await page.keyboard.up('KeyD');
  const after = (await readPlay()).player.x;
  expect(after).toBeGreaterThan(before + 60);

  // 首轮攻击在 1 秒后预警，随后发射弹幕
  await expect.poll(async () => {
    const s = await readPlay();
    return s.projectiles.length + s.telegraphs.length;
  }).toBeGreaterThan(0);

  expect(errors).toEqual([]);
});
