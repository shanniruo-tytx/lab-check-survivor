/** 激励视频广告抽象：H5 默认未接广告平台，返回明确标注的免费体验资格 */
export type AdKind = 'revive' | 'refresh';

export interface AdResult {
  ok: boolean;
  /** true 表示未播放真实广告，仅提供免费体验次数；界面必须如实标注 */
  demo: boolean;
}

export type RewardHandler = (kind: AdKind) => Promise<AdResult>;

let handler: RewardHandler | undefined;

/** 接入真实广告平台时注入；未注入时一律走 demo 降级 */
export function setRewardHandler(fn?: RewardHandler): void {
  handler = fn;
}

export function requestReward(kind: AdKind): Promise<AdResult> {
  if (!handler) return Promise.resolve({ ok: true, demo: true });
  return handler(kind).catch(() => ({ ok: false, demo: false }));
}

export function isRealAdConfigured(): boolean {
  return Boolean(handler);
}
