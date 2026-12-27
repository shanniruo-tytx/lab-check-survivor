/** 音效池：使用原创合成 WAV，复用 H5 版音量配置 */
const adapter = require('./adapter');

const FILES = {
  step: 'sfx_step.wav', telegraph: 'sfx_telegraph.wav', phone: 'sfx_phone.wav',
  hit: 'sfx_hit.wav', upgrade: 'sfx_upgrade.wav', gameover: 'sfx_gameover.wav',
  clear: 'sfx_clear.wav', shield: 'sfx_shield.wav', fire: 'sfx_fire.wav',
};
const VOLUME = {
  step: 0.18, telegraph: 0.45, phone: 0.5, hit: 0.6, upgrade: 0.6,
  gameover: 0.65, clear: 0.4, shield: 0.45, fire: 0.55,
};

function createAudio() {
  const pool = {};
  let muted = false;
  return {
    setMuted(v) { muted = Boolean(v); },
    play(key) {
      if (muted || !FILES[key]) return;
      try {
        let ctx = pool[key];
        if (!ctx) {
          ctx = adapter.createInnerAudioContext();
          if (!ctx) return;
          ctx.src = `/assets/${FILES[key]}`;
          pool[key] = ctx;
        }
        ctx.stop();
        ctx.volume = VOLUME[key] || 0.5;
        ctx.play();
      } catch (_) {}
    },
    destroy() {
      Object.keys(pool).forEach((k) => {
        try { pool[k].destroy(); } catch (_) {}
      });
    },
  };
}

module.exports = { createAudio };
