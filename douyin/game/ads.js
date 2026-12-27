/**
 * 抖音小游戏激励视频广告抽象（复活 / 刷新补给）。
 * 开通「流量主」并在后台创建激励视频广告位后，把 adUnitId 填入 REWARD_AD_UNITS；
 * 未配置时返回 demo=true 的免费体验资格，界面明确标注「未开通广告 · 免费体验」，
 * 绝不伪装成已播放广告。广告播放按 onClose(res.isEnded) 发奖。
 */
const adapter = require('./adapter');

const REWARD_AD_UNITS = {
  revive: '',
  refresh: '',
};

function setAdUnitIds(ids) {
  for (const kind of Object.keys(REWARD_AD_UNITS)) {
    if (ids && typeof ids[kind] === 'string') REWARD_AD_UNITS[kind] = ids[kind];
  }
}

function isRealAdConfigured(kind, ttApi) {
  const api = ttApi || adapter.api();
  return Boolean(REWARD_AD_UNITS[kind] && api && typeof api.createRewardedVideoAd === 'function');
}

function requestReward(kind, ttApi) {
  const api = ttApi || adapter.api();
  if (!isRealAdConfigured(kind, api)) {
    return Promise.resolve({ ok: true, demo: true });
  }
  return new Promise((resolve) => {
    let settled = false;
    let ad = null;
    const finish = (ok, demo = false) => {
      if (settled) return;
      settled = true;
      if (ad) {
        if (typeof ad.offClose === 'function') ad.offClose(onClose);
        if (typeof ad.offError === 'function') ad.offError(onError);
      }
      resolve({ ok, demo });
    };
    const onClose = (res) => finish(Boolean(res && res.isEnded), false);
    const onError = () => finish(false, false);
    try {
      ad = api.createRewardedVideoAd({ adUnitId: REWARD_AD_UNITS[kind] });
      ad.onClose(onClose);
      ad.onError(onError);
      const show = () => {
        const p = ad.show();
        if (p && typeof p.catch === 'function') p.catch(() => {
          const l = ad.load();
          if (l && typeof l.then === 'function') {
            l.then(() => ad.show().catch(() => finish(false))).catch(() => finish(false));
          } else finish(false);
        });
      };
      const l = ad.load();
      if (l && typeof l.then === 'function') l.then(show).catch(() => finish(false));
      else show();
    } catch (_) {
      finish(false);
    }
  });
}

module.exports = { REWARD_AD_UNITS, setAdUnitIds, isRealAdConfigured, requestReward };
