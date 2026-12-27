/** 统一音效播放与静音开关；音频为原创合成 WAV，无背景音乐 */
import Phaser from 'phaser';

export type SfxKey = 'step' | 'telegraph' | 'phone' | 'hit' | 'upgrade' | 'gameover' | 'clear' | 'shield' | 'fire';

const VOLUME: Partial<Record<SfxKey, number>> = {
  step: 0.18,
  telegraph: 0.45,
  phone: 0.5,
  hit: 0.6,
  upgrade: 0.6,
  gameover: 0.65,
  clear: 0.4,
  shield: 0.45,
  fire: 0.55,
};

export class SoundSystem {
  private muted = false;

  constructor(private scene: Phaser.Scene) {
    this.scene.sound.mute = false;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.scene.sound.mute = muted;
  }

  get isMuted(): boolean {
    return this.muted;
  }

  play(key: SfxKey): void {
    if (this.muted) return;
    if (!this.scene.cache.audio.exists(key)) return;
    this.scene.sound.play(key, { volume: VOLUME[key] ?? 0.5 });
  }
}
