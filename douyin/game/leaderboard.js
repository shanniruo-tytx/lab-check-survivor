/**
 * 排行榜数据层（当前为本机榜）。
 * 不冒充全服同步；后续若接入服务端榜，修改 source 返回 'cloud' 即可。
 */
const adapter = require('./adapter');

const KEY = 'lab_check_douyin_leaderboard_v1';
const MAX_ENTRIES = 10;

function loadList() {
  try {
    const arr = adapter.storageGet(KEY);
    return Array.isArray(arr) ? arr : [];
  } catch (_) {
    return [];
  }
}

function submit(summary, title) {
  const entry = {
    seconds: Math.max(0, Math.floor(summary.seconds || 0)),
    hits: summary.hits || 0,
    cleared: summary.cleared || 0,
    title: title || '',
    at: Date.now(),
  };
  const list = loadList().concat([entry])
    .sort((a, b) => b.seconds - a.seconds || a.hits - b.hits || b.cleared - a.cleared)
    .slice(0, MAX_ENTRIES);
  try { adapter.storageSet(KEY, list); } catch (_) {}
  return { list, rank: list.indexOf(entry) + 1, source: 'local' };
}

module.exports = { KEY, MAX_ENTRIES, loadList, submit };
