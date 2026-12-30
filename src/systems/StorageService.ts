/** 版本化本地存档：最高纪录、成就、音效与操作设置，纯本地无后端/账号 */
import { CONTROL_DEFAULTS, isControlMode, isJoystickSize, type ControlMode, type JoystickSize } from '../config/controls';
import { GAME } from '../config/game';
import { titleFor, type RunSummary } from '../config/quotes';

export interface LeaderEntry {
  seconds: number;
  title: string;
  hits: number;
  cleared: number;
  at: number;
}

export interface SaveData {
  version: 1;
  bestSeconds: number;
  bestTitle: string;
  bestHits: number;
  bestCleared: number;
  runs: number;
  achievements: string[];
  muted: boolean;
  controlMode: ControlMode;
  joystickSize: JoystickSize;
  leaderboard: LeaderEntry[];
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
  ...CONTROL_DEFAULTS,
  leaderboard: [],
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
        muted: Boolean(parsed.muted),
        controlMode: isControlMode(parsed.controlMode) ? parsed.controlMode : CONTROL_DEFAULTS.controlMode,
        joystickSize: isJoystickSize(parsed.joystickSize) ? parsed.joystickSize : CONTROL_DEFAULTS.joystickSize,
        leaderboard: Array.isArray(parsed.leaderboard) ? parsed.leaderboard.slice(0, 10) : [],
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

  setControls(controlMode: ControlMode, joystickSize: JoystickSize): SaveData {
    const data = this.load();
    if (isControlMode(controlMode)) data.controlMode = controlMode;
    if (isJoystickSize(joystickSize)) data.joystickSize = joystickSize;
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
    data.leaderboard = [
      ...data.leaderboard,
      {
        seconds: summary.seconds,
        title: titleFor(summary),
        hits: summary.hits,
        cleared: summary.cleared,
        at: Date.now(),
      },
    ].sort((a, b) => b.seconds - a.seconds).slice(0, 10);
    this.save(data);
    return { data, isNewBest };
  }
}
