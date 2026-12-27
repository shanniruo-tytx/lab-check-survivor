/** 版本化本地存档：仅最高纪录、成就与静音设置，无后端/账号 */
import { GAME } from '../config/game';
import { titleFor, type RunSummary } from '../config/quotes';

export interface SaveData {
  version: 1;
  bestSeconds: number;
  bestTitle: string;
  bestHits: number;
  bestCleared: number;
  runs: number;
  achievements: string[];
  muted: boolean;
}

const DEFAULT_SAVE: SaveData = {
  version: 1,
  bestSeconds: 0,
  bestTitle: '暂无纪录',
  bestHits: 0,
  bestCleared: 0,
  runs: 0,
  achievements: [],
  muted: false,
};

function storage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export class StorageService {
  load(): SaveData {
    const ls = storage();
    if (!ls) return { ...DEFAULT_SAVE };
    try {
      const raw = ls.getItem(GAME.STORAGE_KEY);
      if (!raw) return { ...DEFAULT_SAVE };
      const parsed = JSON.parse(raw) as Partial<SaveData>;
      if (parsed.version !== 1) return { ...DEFAULT_SAVE };
      return {
        ...DEFAULT_SAVE,
        ...parsed,
        version: 1,
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : [],
      };
    } catch {
      return { ...DEFAULT_SAVE };
    }
  }

  save(data: SaveData): void {
    const ls = storage();
    if (!ls) return;
    try {
      ls.setItem(GAME.STORAGE_KEY, JSON.stringify(data));
    } catch {
      // 隐私模式或配额满时静默降级为内存存档
    }
  }

  setMuted(muted: boolean): SaveData {
    const data = this.load();
    data.muted = muted;
    this.save(data);
    return data;
  }

  /** 记录一局结果，返回是否刷新最高纪录与更新后的存档 */
  recordRun(summary: RunSummary, newAchievements: string[]): { data: SaveData; isNewBest: boolean } {
    const data = this.load();
    const isNewBest = summary.seconds > data.bestSeconds;
    data.runs += 1;
    if (isNewBest) {
      data.bestSeconds = summary.seconds;
      data.bestTitle = titleFor(summary);
      data.bestHits = summary.hits;
      data.bestCleared = summary.cleared;
    }
    data.achievements = [...new Set([...data.achievements, ...newAchievements])];
    this.save(data);
    return { data, isNewBest };
  }
}
