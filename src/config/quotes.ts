/** 导师语录、称号与成就：全部虚构讽刺，运行时渲染，不烘焙进像素素材 */
import type { AttackId } from './attacks';
import type { SkillId, SkillSet } from './skills';

import type { PickupKind } from './pickups';

/** 反应气泡持续秒数（吃到补给 / 受击时短暂弹出） */
export const REACTION_DURATION = 2.0;

/** 每句台词严格归属于对应招式：模拟层按 attack.id 抽取并随预警/发射同步显示 */
export const BOSS_QUOTES: Record<AttackId, string[]> = {
  result: [
    '今天有什么结果？',
    '实验跑出数了吗？',
    '进度发我一下',
    '这个图怎么还没出？',
  ],
  deadline: [
    'DDL 是今晚十二点',
    '截止日期不改',
    '来不及也要交',
    '倒计时开始了',
  ],
  why: [
    '为什么然后呢？',
    '再解释一下这个现象',
    '你确定这不是偶然？',
    '后续计划呢？',
  ],
  slow_field: [
    '先别走，再聊两句',
    '站住，把细节说完',
    '这问题得当面讲清楚',
    '两分钟，很快的',
  ],
  literature: [
    '这篇文献你看了吗',
    '补一下相关工作',
    '综述读完了吗',
    '引用格式不对',
  ],
  call: [
    '接个电话，急事',
    '夺命连环 Call',
    '刚发的消息看了吗？',
    '现在方便聊两句吗？',
  ],
  burn: [
    '实验台怎么又过热了',
    '这个温度你盯着点',
    '服务器快烧起来了',
    '别离开，马上就好',
  ],
  revision: [
    '还是改回第一版吧',
    '再改一版',
    '我觉得上一版更好',
    '重做，谢谢',
  ],
  meeting: [
    '简单开个会，十分钟',
    '组会马上开始',
    '大家都来讲一下进度',
    '来一下办公室',
  ],
  aura: [
    '我站你旁边看屏幕',
    '站这边别动',
    '给我看看你屏幕',
    '就在这儿等我',
  ],
  groupchat: [
    '群里 @ 你了',
    '全体成员看一下通知',
    '别装没看见',
    '收到请回复',
  ],
  ring: [
    '全员查岗！',
    '每个人汇报一下',
    '我把大家都拉进来了',
    '今晚之前交周报',
  ],
  pull: [
    '来我办公室一趟',
    '现在过来一下',
    '当面说，别发消息',
    '我在办公室等你',
  ],
  review: [
    '盲审意见发你了',
    '逐条回复审稿意见',
    '这处需要补充实验',
    '返修，按意见改',
  ],
};

/** 学生吃到补给时的吐槽：严格按道具 id 抽取，与道具效果一一对应 */
export const PICKUP_QUOTES: Record<PickupKind, string[]> = {
  spirit: [
    '续上一口命，还能再被查三回',
    '这杯下去，精神比导师的期待还高',
    '续命成功，先别告诉导师',
  ],
  calm: [
    '贴张冷静便签，把问号全擦掉',
    '先冷静，弹幕也是纸老虎',
    '深呼吸……然后一键清屏',
  ],
  barrier: [
    '免打扰已挂，此学生正在隐身',
    '门上挂牌子了：查岗勿扰',
    '这两秒，我人间蒸发',
  ],
  haste: [
    '冰美式下肚，跑得比周报还快',
    '咖啡因到账，导师追不上',
    '这速度，够我顺路去趟洗手间',
  ],
  slow: [
    '给问号按了个 0.5 倍速',
    '摸鱼贴一贴，弹幕集体摸鱼',
    '导师的网是不是也卡了？',
  ],
};

/** 学生挨打时导师的补刀嘲讽：严格按致伤招式 id 抽取，与招式机制一一对应 */
export const HIT_QUOTES: Record<AttackId, string[]> = {
  result: [
    '问你结果，不是问你血条',
    '这个问号，答不上来吧',
    '结果没交，精神先交了',
  ],
  deadline: [
    'DDL 不认抢救，只认截图',
    '倒计时归零，精神也归零',
    '延期申请？驳回',
  ],
  why: [
    '为什么挨打？再解释一下',
    '然后呢？然后你血条没了',
    '这个现象，你自己解释',
  ],
  slow_field: [
    '说好的两分钟，我信你个鬼',
    '别走，这话还没说完呢',
    '站住，本次聊天不限时',
  ],
  literature: [
    '文献砸中了，说明你没读',
    '引用格式错了，罚一下',
    '这篇综述，用脸接住了？',
  ],
  call: [
    '接电话吗？现在就接',
    '未接来电 +1，精神 -1',
    '夺命连环，躲得过初一躲不过十五',
  ],
  burn: [
    '实验台过热，你也过热了',
    '温度盯好了吗？烫吧',
    '仪器烧了不要紧，你先冷静',
  ],
  revision: [
    '改回第一版，血条也改回去吧',
    '再改一版，再挨一版',
    '上一版好，至少上一版还有血',
  ],
  meeting: [
    '十分钟会议，三小时起步',
    '简单开个会，简单挨一下',
    '坐下，会议时长由我定',
  ],
  aura: [
    '我站这儿，你往哪躲',
    '屏幕给我看，血条也给我看',
    '贴身指导，包教包挨',
  ],
  groupchat: [
    '群里 @ 你了，装没看见？',
    '已读不回，罚一下',
    '全体成员，挨打统一发货',
  ],
  ring: [
    '全员查岗，一个都别想跑',
    '拉群了，先挨为敬',
    '今晚周报，顺便交个血条',
  ],
  pull: [
    '来我办公室，人没到精神先到',
    '别发消息，过来挨……聊',
    '当面说，挨得更实在',
  ],
  review: [
    '盲审意见：建议重做',
    '逐条回复，先回第一条',
    '补充实验，顺便补点血？',
  ],
};

export const TAGLINE = '你最大的科研障碍，正在询问你的科研进度。';

export interface TitleDef {
  name: string;
  test: (s: RunSummary) => boolean;
}

export interface RunSummary {
  seconds: number;
  hits: number;
  cleared: number;
  skills: SkillId[];
  skillLevels?: Array<[SkillId, number]>;
  sets?: SkillSet[];
}

/** 称号判定按列表顺序取第一个满足项 */
export const TITLES: TitleDef[] = [
  { name: '学术界泥鳅', test: (s) => s.seconds >= 240 && s.hits <= 2 },
  { name: '电话绝缘体', test: (s) => s.seconds >= 120 && s.hits <= 4 },
  { name: '科研耐压测试员', test: (s) => s.seconds >= 90 },
  { name: '已读不回学徒', test: (s) => s.seconds >= 45 },
  { name: '周报逃兵', test: () => true },
];

export function titleFor(summary: RunSummary): string {
  return TITLES.find((t) => t.test(summary))?.name ?? TITLES[TITLES.length - 1].name;
}

export interface AchievementDef {
  id: string;
  name: string;
  desc: string;
  test: (s: RunSummary) => boolean;
}

export const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'survive_60', name: '撑过一分钟', desc: '单局生存达到 60 秒', test: (s) => s.seconds >= 60 },
  { id: 'survive_180', name: '三组会不倒', desc: '单局生存达到 180 秒', test: (s) => s.seconds >= 180 },
  { id: 'no_hit_30', name: '毫无破绽', desc: '前 30 秒未受击', test: (s) => s.seconds >= 30 && s.hits === 0 },
  { id: 'clear_50', name: '日报达人', desc: '单局清除 50 发弹幕', test: (s) => s.cleared >= 50 },
];

export function achievementsFor(summary: RunSummary): string[] {
  return ACHIEVEMENTS.filter((a) => a.test(summary)).map((a) => a.id);
}
