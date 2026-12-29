import { expect, test } from '@playwright/test';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

test.use({
  viewport: { width: 844, height: 390 },
  hasTouch: true,
  isMobile: true,
});

test('移动端 H5：防缩放视口与竖屏横屏提示', async ({ page }) => {
  await page.goto('/?seed=42');
  await expect(page.locator('meta[name="viewport"]')).toHaveAttribute(
    'content', /viewport-fit=cover.*user-scalable=no|user-scalable=no.*viewport-fit=cover/,
  );
  await expect(page.locator('#rotate-tip')).toBeHidden();
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.locator('#rotate-tip')).toBeVisible();
});

test('移动端 H5：触屏拖动虚拟摇杆驱动移动', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));

  await page.goto('/?seed=42');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');
  await page.waitForTimeout(700);

  const readX = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { player: { x: number } };
    };
    return s.debugState.player.x;
  });

  const before = await readX();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', {
    type: 'touchStart', touchPoints: [{ x: 300, y: 230, id: 1 }],
  });
  for (let i = 1; i <= 6; i++) {
    await cdp.send('Input.dispatchTouchEvent', {
      type: 'touchMove', touchPoints: [{ x: 300 + i * 15, y: 230, id: 1 }],
    });
    await page.waitForTimeout(80);
  }
  await page.waitForTimeout(500);
  const after = await readX();
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });

  expect(after).toBeGreaterThan(before + 30);
  expect(errors).toEqual([]);
});

test('移动端 H5：全屏横屏按钮可用，摇杆按屏幕物理像素固定大小', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=42');
  await expect(page.locator('#fs-btn')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');

  const joy = await page.evaluate(() => {
    const game = window.__LAB_GAME__;
    const s = game?.scene.getScene('Play') as unknown as {
      joystickMetrics(): { radius: number; travel: number; knob: number; dead: number };
    };
    const factor = s.joystickScale();
    const m = s.joystickMetrics();
    return {
      factor,
      cssRadius: m.radius / factor,
      cssTravel: m.travel / factor,
      cssKnob: m.knob / factor,
    };
  });
  // 844x390 横屏：摇杆底盘按短边自适应，半径 88~128 CSS px（旧版固定 68px）
  expect(joy.cssRadius).toBeGreaterThanOrEqual(88);
  expect(joy.cssRadius).toBeLessThanOrEqual(128);
  expect(joy.cssTravel).toBeGreaterThan(55);
  expect(joy.cssKnob).toBeGreaterThan(30);

  await page.locator('#fs-btn').click();
  expect(errors).toEqual([]);
});
