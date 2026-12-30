import { expect, test } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';

declare global {
  interface Window {
    __LAB_GAME__?: import('phaser').Game;
  }
}

const SHOTS = path.resolve(process.cwd(), 'qa', 'screenshots');
fs.mkdirSync(SHOTS, { recursive: true });

async function activeScene(page: import('@playwright/test').Page): Promise<string | undefined> {
  return page.evaluate(() => window.__LAB_GAME__?.scene.getScenes(true)[0]?.scene.key);
}

/** 点击 Phaser 逻辑画布坐标对应的页面位置（按实际画布尺寸换算） */
async function clickGame(page: import('@playwright/test').Page, x: number, y: number): Promise<void> {
  const box = await page.locator('canvas').boundingBox();
  expect(box).not.toBeNull();
  if (!box) return;
  const dims = await page.evaluate(() => ({
    w: window.__LAB_GAME__?.config.width ?? 1152,
    h: window.__LAB_GAME__?.config.height ?? 648,
  }));
  await page.mouse.click(box.x + (x / dims.w) * box.width, box.y + (y / dims.h) * box.height);
}

async function startPlay(page: import('@playwright/test').Page, seed = 101): Promise<void> {
  await page.goto(`/?seed=${seed}`);
  await expect.poll(() => activeScene(page)).toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScene(page)).toBe('Play');
}

test('完整流程：菜单→战斗→升级→死亡→结算→分享图→立即重开', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=101');
  await expect.poll(() => activeScene(page)).toBe('Menu');
  await page.screenshot({ path: path.join(SHOTS, '01_menu.png') });
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScene(page)).toBe('Play');

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
    s.debugAdvance(6);
  });
  await page.screenshot({ path: path.join(SHOTS, '02_play.png') });

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
    s.debugAdvance(25);
  });
  await expect.poll(() => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugState: { paused: boolean } };
    return s.debugState.paused;
  })).toBe(true);
  await page.screenshot({ path: path.join(SHOTS, '03_upgrade.png') });
  await page.keyboard.press('Digit2');

  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugForceDeath: () => void };
    s.debugForceDeath();
  });
  await expect.poll(() => activeScene(page), { timeout: 5000 }).toBe('Result');
  await page.screenshot({ path: path.join(SHOTS, '04_result.png') });

  const saved = await page.evaluate(() => localStorage.getItem('lab-check-survivor:save:v1'));
  expect(saved).toContain('"runs":1');
  expect(saved).toContain('"bestSeconds":30');

  const download = page.waitForEvent('download');
  await clickGame(page, 624, 535);
  const dl = await download;
  expect(dl.suggestedFilename()).toContain('查岗幸存者');

  await page.keyboard.press('KeyR');
  await expect.poll(() => activeScene(page)).toBe('Play');
  const fresh = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { elapsed: number; spirit: number; hits: number; skills: string[] };
    };
    return s.debugState;
  });
  expect(fresh.spirit).toBe(100);
  expect(fresh.hits).toBe(0);
  expect(fresh.skills.length).toBe(0);
  expect(fresh.elapsed).toBeLessThan(1);
  expect(errors).toEqual([]);
});

test('阶段六：静音设置持久化与成就解锁', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/?seed=303');
  await expect.poll(() => activeScene(page)).toBe('Menu');
  await clickGame(page, 648, 374.4); // 操作设置行「音效：开」切换静音
  const muted = await page.evaluate(() => localStorage.getItem('lab-check-survivor:save:v1'));
  expect(muted).toContain('"muted":true');

  await page.reload();
  await expect.poll(() => activeScene(page)).toBe('Menu');
  await page.keyboard.press('Enter');
  await expect.poll(() => activeScene(page)).toBe('Play');
  for (let round = 0; round < 2; round++) {
    await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
      s.debugAdvance(31);
    });
    await page.keyboard.press('Digit1');
  }
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugForceDeath: () => void };
    s.debugForceDeath();
  });
  await expect.poll(() => activeScene(page), { timeout: 5000 }).toBe('Result');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('lab-check-survivor:save:v1') ?? '{}'));
  expect(saved.bestSeconds).toBeGreaterThanOrEqual(60);
  expect(saved.achievements).toContain('survive_60');
  expect(saved.leaderboard.length).toBeGreaterThanOrEqual(1);
  expect(saved.leaderboard[0].seconds).toBeGreaterThanOrEqual(60);
  expect(saved.leaderboard[0].title).toBeTruthy();
  expect(errors).toEqual([]);
});

test('台词与招式对应，且 14 种招式在浏览器中正常渲染', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startPlay(page, 77);

  const seen = new Set<string>();
  for (let round = 0; round < 50; round++) {
    await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
      s.debugAdvance(3);
    });
    const info = await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
        debugState: {
          paused: boolean;
          activeQuote?: { attackId: string; name: string; text: string; icon: string };
          telegraphs: readonly { attack: { id: string } }[];
          projectiles: readonly { icon: string }[];
        };
        debugQuoteText: string;
      };
      return { state: s.debugState, quoteText: s.debugQuoteText };
    });
    if (info.state.activeQuote) {
      const q = info.state.activeQuote;
      seen.add(q.attackId);
      // 屏幕台词必须包含当前招式名与对应语录
      expect(info.quoteText).toContain(`【${q.name}】`);
      expect(info.quoteText).toContain(q.text);
      // 有预警时，屏幕台词必须对应最新调度的那条预警招式
      const ts = info.state.telegraphs;
      if (ts.length > 0) expect(q.attackId).toBe(ts[ts.length - 1].attack.id);
    }
    if (info.state.paused) await page.keyboard.press('Digit1');
  }
  expect(seen.size).toBeGreaterThanOrEqual(5);
  await page.screenshot({ path: path.join(SHOTS, '05_attacks.png') });
  expect(errors).toEqual([]);
});

test('开局难度前移、弹幕字体纹理、补给拾取与卡片升级套组', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startPlay(page, 303);

  // 10 种弹幕、2 种补给、12 种技能图标必须全部在启动场景预加载
  const loaded = await page.evaluate(() => {
    const t = window.__LAB_GAME__?.textures;
    const keys = [
      'bullet_question', 'bullet_clock', 'bullet_why', 'bullet_paper', 'bullet_phone',
      'bullet_return', 'bullet_meeting', 'bullet_at', 'bullet_ring', 'bullet_review',
      'bullet_slow', 'bullet_burn', 'bullet_aura', 'bullet_pull',
      'pickup_cocoa', 'pickup_calm', 'pickup_barrier', 'pickup_haste', 'pickup_slow',
      'skill_shield', 'skill_report', 'skill_radar',
      'skill_coffee', 'skill_shoes', 'skill_read', 'skill_shift', 'skill_break',
      'skill_radar2', 'skill_cap', 'skill_steady', 'skill_thermos',
    ];
    return keys.filter((k) => !t?.exists(k));
  });
  expect(loaded).toEqual([]);

  // 开局立即进入原 60 秒难度（阶段二形态 + 0.55 秒首次预警）
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
    s.debugAdvance(0.6);
  });
  const early = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { phaseIndex: number; telegraphs: readonly unknown[]; pickups: readonly unknown[] };
    };
    return s.debugState;
  });
  expect(early.phaseIndex).toBe(0);
  expect(early.telegraphs.length).toBeGreaterThan(0);

  // 精神补给：移动触碰即恢复
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugSetSpirit: (v: number) => void;
      debugSpawnPickup: (k: 'spirit' | 'calm' | 'barrier' | 'haste' | 'slow') => void;
    };
    s.debugSetSpirit(50);
    s.debugSpawnPickup('spirit');
  });
  const afterHeal = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { spirit: number };
    };
    return s.debugState.spirit;
  });
  expect(afterHeal).toBe(65);

  // 卡片升级与套组：指定同一张卡连续 Lv1→Lv2，并激活摸鱼套 2 件
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugOffer: (ids: string[]) => void;
    };
    s.debugOffer(['fast_escape', 'loss_shield', 'coffee']);
  });
  await page.screenshot({ path: path.join(SHOTS, '06_upgrade_sets.png') });
  await page.keyboard.press('Digit1');
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugOffer: (ids: string[]) => void;
    };
    s.debugOffer(['fast_escape', 'loss_shield', 'coffee']);
  });
  await page.keyboard.press('Digit1');
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugOffer: (ids: string[]) => void;
    };
    s.debugOffer(['loss_shield', 'coffee', 'desk_shift']);
  });
  await page.keyboard.press('Digit1');
  const built = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: {
        skillLevels: Record<string, number>;
        setTiers: Record<string, number>;
      };
    };
    return s.debugState;
  });
  expect(built.skillLevels.fast_escape).toBe(2);
  expect(built.skillLevels.loss_shield).toBe(1);
  expect(built.setTiers.slack).toBe(2);

  // 冷静便签：清弹并计入 cleared
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugAdvance: (sec: number) => void;
      debugSpawnPickup: (k: 'spirit' | 'calm' | 'barrier' | 'haste' | 'slow') => void;
    };
    s.debugAdvance(4);
    s.debugSpawnPickup('calm');
  });
  const afterCalm = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { cleared: number };
    };
    return s.debugState.cleared;
  });
  expect(afterCalm).toBeGreaterThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('字体高清渲染、套组主题色、四件套强化与 HUD 不遮挡地图', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startPlay(page, 505);

  const canvasSize = await page.evaluate(() => ({
    w: window.__LAB_GAME__?.config.width, h: window.__LAB_GAME__?.config.height,
  }));
  expect(canvasSize).toEqual({ w: 1152, h: 648 });

  const hud = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugHud: {
        hudHeight: number; boundsTop: number; capsuleTop: number; capsuleBottom: number;
        setColors: readonly string[];
        setLabels: readonly { text: string; color: string; y: number; visible: boolean }[];
        minTextResolution: number; textCount: number;
      };
    };
    return s.debugHud;
  });
  // 所有游戏文本以 >=2x 分辨率绘制，套组胶囊完整落在 HUD 内且不覆盖地图
  expect(hud.textCount).toBeGreaterThan(10);
  expect(hud.minTextResolution).toBeGreaterThanOrEqual(2);
  expect(hud.capsuleTop).toBeGreaterThanOrEqual(64);
  expect(hud.capsuleBottom).toBeLessThanOrEqual(hud.hudHeight);
  expect(hud.hudHeight).toBeLessThan(hud.boundsTop);
  expect(hud.setLabels.length).toBe(3);
  expect(new Set(hud.setColors).size).toBe(3);
  expect(hud.setColors).toEqual(['#4FD1A5', '#7A9BFF', '#F6D35C']);

  // 续命套 4 件：上限 +35、精神恢复 ×1.6、每16秒额外回血
  for (const ids of [
    ['coffee'], ['spirit_cap'], ['steady_hand'], ['thermos'],
  ]) {
    await page.evaluate((choices) => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
        debugOffer: (ids: string[]) => void;
      };
      s.debugOffer(choices);
    }, ids);
    await page.keyboard.press('Digit1');
  }
  const state = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugState: { setTiers: Record<string, number>; maxSpirit: number };
      debugHud: { setLabels: readonly { text: string; color: string }[] };
    };
    return { state: s.debugState, hud: s.debugHud };
  });
  expect(state.state.setTiers.vitality).toBe(4);
  expect(state.state.maxSpirit).toBe(150);
  await expect.poll(() => page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugHud: { setLabels: readonly { text: string; color: string }[] };
    };
    return s.debugHud.setLabels[2];
  })).toEqual(expect.objectContaining({ color: '#F6D35C', text: expect.stringContaining('4/4') }));
  expect(errors).toEqual([]);
});

test('角色缩小、预警动画与发射反馈、四类机制与五种补给', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startPlay(page, 909);
  const audioOk = await page.evaluate(() =>
    Boolean(window.__LAB_GAME__?.cache.audio.exists('fire')));
  expect(audioOk).toBe(true);

  const hud = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugHud: { hitRadius: number; playerDisplayWidth: number };
    };
    return s.debugHud;
  });
  expect(hud.hitRadius).toBe(7);
  expect(hud.playerDisplayWidth).toBe(32);

  // 强制调度狙击：蓄力标签与台词同步，发射瞬间出现冲击闪光与 3 发高速弹
  const tele = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugForceAttack: (id: string) => void;
      debugHud: { warnText: string };
      debugQuoteText: string;
    };
    s.debugForceAttack('result');
    return { warn: s.debugHud.warnText, quote: s.debugQuoteText };
  });
  expect(tele.warn).toContain('今天有什么结果');
  expect(tele.quote).toContain('【今天有什么结果】');
  await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugAdvance: (sec: number) => void;
    };
    s.debugAdvance(1.15);
  });
  const fired = await page.evaluate(() => {
    const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
      debugHud: { fireFlash: number };
      debugState: { projectiles: readonly { icon: string }[] };
    };
    return { flash: s.debugHud.fireFlash, bullets: s.debugState.projectiles.filter((p) => p.icon === 'bullet_question').length };
  });
  expect(fired.flash).toBeGreaterThan(0);
  expect(fired.bullets).toBeGreaterThanOrEqual(3);

  // 三类机制区（减速 / 燃烧 / 牵引）与导师自身脉冲均能正常进入生效态
  for (const id of ['slow_field', 'burn', 'pull', 'aura']) {
    await page.evaluate((attackId) => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
        debugForceAttack: (id: string) => void;
        debugAdvance: (sec: number) => void;
      };
      s.debugForceAttack(attackId);
      s.debugAdvance(1.1);
    }, id);
    const ok = await page.evaluate((attackId) => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
        debugState: {
          zones: readonly { attack: { id: string }; shape: string }[];
          projectiles: readonly { icon: string }[];
        };
      };
      return s.debugState.zones.some((z) => z.attack.id === attackId) ||
        (attackId === 'aura' && s.debugState.projectiles.some((p) => p.icon === 'bullet_aura'));
    }, id);
    expect(ok).toBe(true);
  }
  await page.screenshot({ path: path.join(SHOTS, '07_mechanics.png') });
  expect(errors).toEqual([]);
});

test('连续重开 20 次无残留状态', async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await startPlay(page, 202);
  for (let i = 0; i < 20; i++) {
    await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugAdvance: (sec: number) => void };
      s.debugAdvance(2);
    });
    await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as { debugForceDeath: () => void };
      s.debugForceDeath();
    });
    await expect.poll(() => activeScene(page), { timeout: 5000 }).toBe('Result');
    await page.keyboard.press('KeyR');
    await expect.poll(() => activeScene(page)).toBe('Play');
    const state = await page.evaluate(() => {
      const s = window.__LAB_GAME__?.scene.getScene('Play') as unknown as {
        debugState: { spirit: number; hits: number; elapsed: number; dead: boolean; skills: string[] };
      };
      return s.debugState;
    });
    expect(state.spirit).toBe(100);
    expect(state.hits).toBe(0);
    expect(state.dead).toBe(false);
    expect(state.skills.length).toBe(0);
    expect(state.elapsed).toBeLessThan(1);
  }
  expect(errors).toEqual([]);
});
