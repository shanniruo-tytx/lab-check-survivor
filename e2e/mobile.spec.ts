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

test('移动端 H5：全屏横屏按钮可用，摇杆按机型短边自适应', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=42');
  await expect(page.locator('#fs-btn')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');

  const read = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugControls: {
        mode: string; size: string; radiusCss: number; travelCss: number;
        knobCss: number; dpadCss: number; manualPause: boolean;
      };
    };
    return s.debugControls;
  });
  const joy = await read();
  // 844x390 横屏短边 390：默认中档半径 390*0.145≈56.5 CSS px（直径约 113px）
  expect(joy.size).toBe('medium');
  expect(joy.radiusCss).toBeGreaterThanOrEqual(44);
  expect(joy.radiusCss).toBeLessThanOrEqual(68);
  expect(joy.travelCss).toBeGreaterThan(30);
  expect(joy.knobCss).toBeGreaterThan(15);
  expect(joy.dpadCss).toBeGreaterThanOrEqual(44);

  await page.locator('#fs-btn').click();
  expect(errors).toEqual([]);
});

test('移动端 H5：可切换摇杆大小与固定/活动/四按键模式并持久化', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=42');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');
  await page.keyboard.press('Escape');
  const read = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugControls: { mode: string; size: string; manualPause: boolean; settingsOverlay: boolean };
    };
    return s.debugControls;
  });
  expect((await read()).manualPause).toBe(true);
  await page.waitForTimeout(150); // 等暂停浮层的输入命中表刷新一帧

  // 按实际 canvas boundingBox 换算逻辑坐标，避免安全区/居中偏移误差
  const click = async (x: number, y: number) => {
    const box = await page.locator('canvas').boundingBox();
    if (!box) throw new Error('canvas 未找到');
    await page.mouse.click(box.x + (x / 1152) * box.width, box.y + (y / 648) * box.height);
    // 软件渲染帧率较低，等待两帧 rAF 确保 Phaser 完成输入命中表刷新
    await page.evaluate(() => new Promise<void>((r) =>
      requestAnimationFrame(() => requestAnimationFrame(() => r()))));
    await page.waitForTimeout(120);
  };
  await click(722, 262); // 暂停面板「操作设置」
  expect((await read()).settingsOverlay).toBe(true);
  await click(714, 314); // 摇杆大小「大」
  await click(576, 186); // 操作方式「固定摇杆」
  await click(712, 548); // 完成返回暂停菜单
  await click(430, 262); // 继续游戏

  const after = await read();
  expect(after.manualPause).toBe(false);
  expect(after.size).toBe('large');
  expect(after.mode).toBe('fixed');
  expect(JSON.parse(await page.evaluate(() => localStorage.getItem('lab-check-survivor:save:v1') || '{}')))
    .toMatchObject({ controlMode: 'fixed', joystickSize: 'large' });
  expect(errors).toEqual([]);
});

test('移动端 H5：Esc 暂停冻结模拟，继续后恢复推进', async ({ page }) => {
  await page.goto('/?seed=42');
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key))
    .toBe('Play');
  await page.waitForTimeout(300);
  const elapsed = () => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { elapsed: number };
    };
    return s.debugState.elapsed;
  });
  await page.keyboard.press('Escape');
  const t0 = await elapsed();
  await page.waitForTimeout(450);
  expect(await elapsed()).toBeCloseTo(t0, 2);
  await page.keyboard.press('Escape');
  await expect.poll(elapsed, { timeout: 5000 }).toBeGreaterThan(t0 + 0.2);
});
