/** 场地内可拾取补给：仅靠移动触碰生效，不增加操作维度 */
export type PickupKind = 'spirit' | 'calm' | 'barrier' | 'haste' | 'slow';

export interface PickupConfig {
  id: PickupKind;
  name: string;
  short: string;
  icon: string;
  color: number;
  colorHex: string;
  /** 生成权重 */
  weight: number;
}

export const PICKUPS: readonly PickupConfig[] = [
  { id: 'spirit', name: '续命热可可', short: '+精神', icon: 'pickup_cocoa', color: 0x75c9a5, colorHex: '#75C9A5', weight: 30 },
  { id: 'calm', name: '冷静便签', short: '清弹幕', icon: 'pickup_calm', color: 0x438a9a, colorHex: '#438A9A', weight: 22 },
  { id: 'barrier', name: '免打扰牌', short: '短暂无敌', icon: 'pickup_barrier', color: 0x7a9bff, colorHex: '#7A9BFF', weight: 16 },
  { id: 'haste', name: '冰美式', short: '加速', icon: 'pickup_haste', color: 0x4fd1e5, colorHex: '#4FD1E5', weight: 16 },
  { id: 'slow', name: '摸鱼缓速贴', short: '弹幕减速', icon: 'pickup_slow', color: 0xf6d35c, colorHex: '#F6D35C', weight: 16 },
];

export const PICKUP_BY_ID: Record<PickupKind, PickupConfig> = Object.fromEntries(
  PICKUPS.map((p) => [p.id, p]),
) as Record<PickupKind, PickupConfig>;
