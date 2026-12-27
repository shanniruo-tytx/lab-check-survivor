/**
 * 排行榜数据层（当前为「本机榜」）。
 * 云端服务确认开通后，可在此接入云数据库并令 source 返回 'cloud'；
 * 在此之前界面明确标注「本机排行榜 · 云端未开启」，不冒充全服同步。
 */
const KEY = 'lab_check_leaderboard_v1';
const MAX_ENTRIES = 10;

function defaultStore() {
  return typeof wx !== 'undefined' ? wx : null;
}

function loadList(store) {
  const s = store || defaultStore();
  if (!s || typeof s.getStorageSync !== 'function') return [];
  try {
    const arr = s.getStorageSync(KEY);
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function submit(summary, title, store) {
  const s = store || defaultStore();
  const entry = {
    seconds: Math.max(0, Math.floor(summary.seconds || 0)),
    hits: summary.hits || 0,
    cleared: summary.cleared || 0,
    title: title || '',
    at: Date.now(),
  };
  const list = loadList(s).concat([entry])
    .sort((a, b) => b.seconds - a.seconds || a.hits - b.hits || b.cleared - a.cleared)
    .slice(0, MAX_ENTRIES);
  if (s && typeof s.setStorageSync === 'function') {
    try { s.setStorageSync(KEY, list); } catch (_) { /* 存储满时忽略，不阻断结算 */ }
  }
  const rank = list.indexOf(entry) + 1;
  return { list, rank, source: 'local' };
}

module.exports = { KEY, MAX_ENTRIES, loadList, submit };
