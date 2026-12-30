# 《查岗幸存者》开发任务清单与决策记录

## 输入依据
- `input_docs/GDD.md`（GDD V0.2，规则与数值依据）
- `input_docs/PROMPTS.md`（美术与开发提示词）
- `input_docs/AGENTS.md`（工程约束）
- `input_docs/art_reference.png`（视觉基准，非已切片运行素材）
- `input_docs/查岗幸存者_完整设计书.docx`（与上述文本一致）

## 范围决策（冲突以用户提示词的严格限制为准，后续用户明确扩范围则更新本表）
| # | 冲突点 | 决策 |
|---|---|---|
| 1 | 美术总览含「拾取物 / Buff 掉落」、爱心血条、后续能力 | 初版不实现；**后续用户明确要求「缺少交互的血包什么的」，迭代二起加入纯移动触碰的补给（迭代四扩至 5 种：续命热可可 / 冷静便签 / 免打扰牌 / 冰美式 / 摸鱼缓速贴），不增加任何新按键或玩法维度**，仍无爱心血条 |
| 2 | 总览导师 48×48 三阶段 vs GDD 写 32×32 | 阶段一/二 32×32 源像素，阶段三（120s 后六臂完全体）48×48；同属单一导师 Boss 的阶段形态 |
| 3 | GDD 要求 5–10 人试玩 | 本环境无法组织真人试玩；以自动化浏览器 E2E + 数值模拟压测替代，真人试玩标记为待补验收 |
| 4 | GDD 要求「基础美术像素 3 倍整数放大」 | 迭代四起角色（玩家与导师阶段一/二）改为 1× 输出（32×32 单元格），可见躯干约 13px 与 `HIT_RADIUS=7` 一致；地图仍为 3×，弹幕与补给 1×（可见核心与半径 8 一致），技能/特效 2×；阶段三导师 48×48 源 1× 输出（比阶段一二大 1.5 倍） |
| 5 | 总览含宣传封面 | 仅保留为视觉参考，不制作额外非玩法贴图；分享卡由运行时按真实战绩绘制 |
| 6 | 试玩反馈「台词与招式对不上、攻击太单一」 | 保留 GDD 原 5 招解锁/预警数值，按 15s 节奏扩充至 10 招；台词由模拟层 `activeQuote` 随预警与发射同步，并在画面上显示【招式名】 |
| 7 | 试玩反馈「前 1 分钟太容易、子弹字体不清、受击判定与人物不一致、人物太大、缺血包、卡片少」 | 难度曲线裁去原前 60 秒（开局即原 60s 强度、阶段二形态、前 5 招），补齐全部弹幕纹理预加载并给中央净空底板提高短词可读性，角色 2× + 判定半径 11，新增 2 种可拾取补给，能力扩至 12 张 × Lv3 + 3 套组 2/4 件协同。仍严格限定单一弹幕生存玩法、单一 Boss、一张地图、纯移动 |
| 8 | 迭代三反馈「字体糊、4 件套不够强、套组缺主题色、HUD 盖地图、地图偏小」 | 文字统一 2× 分辨率渲染（小字 3×）、弹幕净空底板真正生效；4 件套改为质变效果；三套组青绿/蓝紫/暖金主题色；画布扩至 1152×648（可行走面积 +36%），套组协同栏移入 HUD 第二行（y=68..96 < 地图起始 y=112），不覆盖地图 |
| 9 | 迭代四反馈「狙击和 DDL 太弱、补给种类少、预警动画看不出攻击发生、老师缺范围减速/燃烧/自身攻击/强制位移、人物仍太大」 | 狙击改 3 波 300 速重新锁定、DDL 改 4 发 165 速强追踪；新增 4 类机制招式共 14 招；补给扩至 5 种；预警加入机制分色、Boss 蓄力进度环与招式标签、扫描填充，发射瞬间冲击波/闪屏/专用音效；角色 1× + 判定半径 7。仍严格限定单一弹幕生存、单一 Boss、一张地图、纯移动、12 张能力卡 |

## 职责分工（单人兼任）
- 游戏策划：GDD 规则固化到 `src/config/*`，数值平衡与验收标准
- 游戏程序 / 技术美术：`src/systems/*`、`src/scenes/*`、资源配置与纹理管线
- 像素美术：`tools/generate_assets.py` 原创逐像素绘制透明 PNG，附来源记录
- 测试：`tests/*.test.ts`（Vitest 规则）+ `e2e/*.spec.ts`（Playwright 浏览器）+ 性能实测
- 发布：Vite 静态构建、`dist/` 可独立部署

## 阶段与验收物（全部完成，实测见 `qa/QA_REPORT.md`）
| 阶段 | 交付物 | 验收方式 | 状态 |
|---|---|---|---|
| 一 | 工程结构、配置、任务清单、决策记录 | `npm run typecheck` 通过 | 完成 |
| 二 | 移动、单发瞄准弹、预警、碰撞、精神值、死亡重开 | 规则单测 + 浏览器运行验证 | 完成 |
| 三 | 十四类攻击、机制区域与近身压迫、预警动画、难度曲线、阶段形态、安全空间约束、台词强绑定 | 规则单测 + 300s 调度压测 | 完成 |
| 四 | 30s 暂停三选一、12 张可升级至 Lv3 的能力、3 套组协同、池空回血 | 规则单测 + 浏览器升级流程验证 | 完成 |
| 五 | 原创像素 PNG 全套、透明背景与锚点校验、替换占位符 | 63 PNG 质检 + 浏览器视觉核验 | 完成 |
| 六 | 9 个原创 WAV 音效、结算称号、最高纪录/成就、分享图 | 浏览器流程验证 + localStorage 校验 | 完成 |
| 七 | typecheck、45 单测、9 E2E、20 次连续重开、帧率实测、构建 | 实际命令与结果记录 | 完成 |

## 迭代记录
### 迭代一：台词对应与招式扩充
- **根因 1**：旧实现由 `telegraph` 事件触发固定 2.2 秒台词定时器，而预警仅 0.6–1.2 秒，弹幕发射后台词滞留并被下一发覆盖。改为 `Simulation.activeQuote` 状态，随预警调度创建、开火至少保留 0.45 秒、暂停时冻结；渲染层显示【招式名】+ 图标 + 专属台词。
- **根因 2**：旧实现全程仅 5 招。现扩为 10 招，各带独立 32×32 图标与短词，配 8 种弹道形态；最近两招不重复调度，区域攻击任意时刻最多 1 个且安全间隔 ≥2.8 秒。

### 迭代二：开局难度、弹幕可读性、角色判定、补给与套组
- **根因 A（子弹字体模糊）**：`BootScene` 只预加载了 4 张弹幕纹理，6 张新图标全部回退到同一张气泡图，再叠 9px 粗描边文字。修复：预加载全部 10 张；10 张图标中央统一绘制深色描边 + 米白净空底板，短词按长度 13/11/9px 深色粗体渲染。
- **根因 B（判定与人物不一致）**：角色 3× 输出可见躯干宽约 33px，而 `HIT_RADIUS` 仅 9。修复：角色改 2× 输出（躯干约 22px），判定半径 11，弹幕半径 8，光环与预警偏移同步缩小。
- **难度裁剪**：`DIFFICULTY.START_OFFSET=60` 映射攻击间隔与招式解锁，首击延迟 0.55s，阶段二/三形态分别在 0/120s，组合压迫 120s；升级节奏仍为每 30 秒一次。
- **补给**：每 10–14 秒在避开玩家/ Boss/危险区的位置生成，11 秒后消失；热可可 +15 精神（受保温杯/续命套加成），冷静便签清除半径 110 内弹幕；群消息雷达可缩短间隔并提升同屏上限。
- **卡片**：12 张卡分摸鱼/情报/续命三套，每张可升 3 级，三选一优先覆盖不同套组；同套 2/4 件激活协同，HUD 与结算/分享图显示等级与套组。
- **顺带修复**：Phaser 复用 Scene 实例时 `PlayScene` 对象池未清空，连续重开后旧槽位持有已销毁 GameObject，多图标预加载后触发 `setTexture` 崩溃；现于 `init()` 统一清空全部池与缓存。

### 迭代三：字体锐化、四件套质变、套组主题色、HUD 分区与地图扩容
- **字体糊的根因 1**：`generate_assets.py` 中 9 处 `bullet_badge(g)` 写在 `return g` 之后（不可达），`bullet_review` 漏调，`icon_shield` 反被误调；中央净空底板从未生效。现已全部移到 `return` 前并扩大至 24×16 深框 + 22×14 米白净空，资源质检新增「中央米白像素 ≥140」断言防回归。
- **字体糊的根因 2**：`pixelArt: true` + `Scale.FIT` 会把 1× 分辨率的 10–16px 中文文字最近邻放大，字形发糊。现 `textStyle()` 统一 `resolution: 2`，弹幕短词/徽标/套组胶囊用 `resolution: 3`，短词字号升至 14/12/11px、语录与 HUD 字号同步放大并减薄描边。
- **四件套强化**：摸鱼 4 件 = 常驻移速 +15% + 受击 1.2s 疾跑 +45% + 受击无敌 +0.35s；情报 4 件 = 预警再 +0.35s + 每 12s 清半径 200 弹幕；续命 4 件 = 上限 +35 并立即回 35 + 恢复 ×1.6 + 每 16s 额外回 8 精神。
- **主题色**：摸鱼青绿 `#4FD1A5`、情报蓝紫 `#7A9BFF`、续命暖金 `#F6D35C`，避开危险橙红；套组胶囊、升级卡片顶部横条与协同说明统一按套组着色。
- **HUD 与地图**：画布 960×540 → 1152×648，`HUD_HEIGHT` 64 → 100，套组协同独立占 y=68..96 的第二行（地图可行走区从 y=112 开始），不再遮挡地图；可行走面积由 888×440 增至 1080×500（+38%）；Boss 活动区与实验室家具同步扩展。

### 迭代四：招式强化、机制扩充、补给多样化、预警动画与角色再缩小
- **狙击/DDL 加强**：`result` 由单发 160 速改为 3 波 300 速重新锁定狙击（`reaim: true`，每 0.24s 重算瞄准角，横向持续走位可躲）；`deadline` 由 2 发 110 速改为 4 发 165 速、转向 1.85 rad/s、追踪 4s（仍低于玩家 180 速，可绕开）。GDD 五招的 `unlockAt` 与 `telegraph` 保持不变。
- **四类新机制招式**（总 14 招，各配独立图标/短词/4 句台词/机制色）：`slow_field` 40s 范围减速 3.5s（移速 ×0.45）；`burn` 70s 矩形燃烧 3s（每 0.55s 扣 5 精神）；`aura` 100s 导师自身近身压迫圈（38px，每 0.9s 扣 8）+ 3 波周围扩散脉冲；`pull` 135s 强制牵引（向导师 155px/s < 玩家 180，可反向挣脱）。区域类仍受「同屏最多 1 个、间隔 ≥2.8 秒」约束。
- **预警动画与发射反馈**：按机制分色（伤害橙红/狙击亮红/减速蓝紫/燃烧琥珀/压迫紫红/牵引青蓝）；Boss 脚下收缩蓄力环 + 进度弧 + 招式名标签；区域填充扫描与旋转刻线；发射瞬间 `sfx_fire.wav` + 冲击波扩散 + 屏幕边缘闪光 + 轻微震屏。修复「预警与发射无视觉区分」的根因（旧版 `case 'fire'` 为空）。
- **补给扩至 5 种**：热可可 30%、冷静便签 22%、免打扰牌 16%（2.6s 无敌）、冰美式 16%（5s 移速 +35%）、缓速贴 16%（5s 弹幕速度 ×0.55），同屏上限 3（雷达 Lv3 提至 5），HUD 显示激活状态。
- **角色再缩小**：玩家/导师 1× 输出（32×32 单元格），`HIT_RADIUS` 11→7，护盾光环 22→15、预警符号偏移同步，阶段三导师 48×48（1.5 倍）。

### 迭代五：招式命名校准、H5 多端兼容与原生微信小程序
- **命名校准**：`aura` 招式原名「别靠太近」与其「导师贴身压迫 + 三波自身扩散脉冲」机制及查岗主题不符，改名「贴身查岗」（弹幕字「盯」），首句台词同步改为「我站你旁边看屏幕」，与「全员查岗」形成一对一 / 全体对照。
- **H5 移动端兼容**：`index.html` 补 `viewport-fit=cover`、防缩放、安全区、防选中/长按与竖屏横屏提示；`PlayScene` 新增跟随式虚拟摇杆（多点触控主指针拖动任意位置移动，死区 10px、满幅 52px，暂停/弹窗自动收起）；`main.ts` 增加 iOS 首次手势恢复 AudioContext 与横竖屏切换后 `scale.refresh()`。`e2e/mobile.spec.ts` 用真实 CDP 触屏事件验证横屏提示与摇杆移动。
- **线上 H5 发版**：`dist/` 作为静态站点发布，附基础访问统计脚本；分享链接见交付消息，可在「设置—数据管理—应用」管理。
- **原生微信小程序**：在 `miniprogram/` 建立原生小程序工程（强制横屏 `pageOrientation: landscape`），复用 `Simulation.ts` 与全部配置/63 PNG/9 WAV——通过 `tools/build_miniprogram.mjs`（esbuild 打包 `tools/mp-entry.ts` → `miniprogram/game/sim.js` + 逐文件同步素材）生成；`game/renderer.js` 用 Canvas 2D 重写全部画面与 HUD，交互按逻辑坐标命中复用 UI 区域常量，摇杆与 H5 一致；`game/storage.js` 与 `game/audio.js` 分别对接 `wx.setStorageSync` 与 `wx.createInnerAudioContext`。接入基础访问统计依赖。
- **工具异常与处理**：`workbuddy_miniprogram_scaffold` 因内置模板 `manifest.json` 记录的 `app.js` 哈希（`9b6231…`）与实际文件（`31bafc…`）不符报 `template_unavailable`；改为直接展开同一官方模板资产目录，工程结构与约束一致。另 Windows 中文路径下 Node 22 的 `fs.cpSync` 会触发进程崩溃（0xC0000409），构建脚本改用 `readdirSync + copyFileSync` 逐文件复制。
- **校验**：`node tools/validate_miniprogram.mjs` 校验页面结构、63 张纹理、30 秒模拟推进与 menu/play/upgrade/result 四态渲染及按钮命中；小程序包约 413KB（不含 node_modules）。

### 迭代六：弱招与清弹补给增强（含二次微调）
- **「?」（`result` 今天有什么结果）**：由 3 波 × 1 发 300 速单发狙击 → 3 波 × 5 发 320 速、26° 小扇面、仍逐波 `reaim` 重锁（一次共 15 发，横向持续走位仍可穿缝）。
- **「改」（`revision` 改回第一版）**：由单波 3 发 185 速 → 双波 × 5 发 210 速、78° 扇面、0.55s 波间隔、1.6s 折返（射程 336px，较首次加强的 230px 再 +46%）、12° 波间旋转，形成覆盖到玩家下半场的「去+回」双层夹击。
- **DDL（`deadline`）**：由 4 发 165 速、60° 扇面 → **6 发 165 速、90° 扇面**，转向 1.75 rad/s、追踪 3.8s（仍低于玩家 180 速，可绕开）。
- **冷静便签**：清弹半径 110 → 200，`CALM_INVULN` 新增清弹后 0.75s 短无敌防补刀；保温杯冷静范围加成 30/60/90 → 45/90/135（Lv3 总半径 335）；`clear` 事件携带 `radius`，H5 与小程序同步绘制按实际半径扩散的青蓝冲击环，飘字补「· 护身」。
- **平衡回归**：12 种子双反应模型压测，高反应中位 177s、普通反应中位 69s（迭代五为 177s / 153s），仍在可玩区间；46 单测 + 11 E2E + 小程序冒烟全过。用户确认后已将迭代六最终版覆盖发布至原 H5 公网链接（verified: true，链接不变）；小程序应用卡已复用刷新，仍未正式发布。

### 迭代七：移动端全屏视口与摇杆物理尺寸
- **摇杆太小根因**：H5 `PlayScene` 与小程序 `renderer.js` 均把摇杆半径 52 画在 1152×648 逻辑坐标里，画布经 `FIT` 缩小至手机屏幕时半径同比缩到约 26–31px。现改为按屏幕物理像素固定：底盘半径 68px（直径 136px）、死区 12px、满幅 68px、摇杆头半径 26px、位移 44px，通过 `this.scale.displayScale.x`（H5）与 `stageScale`（小程序）反算逻辑值，缩放再小手感也不变。
- **地址栏与全屏**：`index.html` 改用 `100dvh` 并仅让出左右安全区（横屏刘海在两侧，上下不再二次压小）；新增触屏常驻「全屏横屏」按钮与竖屏遮罩「一键全屏横屏」按钮；`main.ts` 在触屏首次手势中调用 `requestFullscreen`（含 webkit 前缀）+ `screen.orientation.lock('landscape')` + `scrollTo(0,1)` 收起地址栏，并监听 `visualViewport.resize`、`resize`、`orientationchange` 实时刷新画布边界。不支持的浏览器静默降级。
- **平台限制**：iOS Safari 与微信内置 WebView 不允许网页强制旋转屏幕或调用 Fullscreen；竖屏提示内已给出「微信右上角 ··· → 在浏览器打开」指引。要在微信内原生强制横屏、无地址栏，需使用已配置 `pageOrientation: landscape` 的原生小程序版。
- **验证与上线**：46 单测 + 12 E2E（新增摇杆物理尺寸与全屏按钮用例）+ 构建 + 小程序冒烟全过。用户确认后已覆盖发布至原 H5 公网链接（verified: true，HTTP 200，链接不变）；小程序源码同步了摇杆物理尺寸，应用卡仍未正式发布。

### 迭代八：小程序试用版修复、全屏铺满、操作模式与导师机动性
- **人物不显示（致命 bug 根因）**：小程序 `renderer.js` 中 `const dir = DIRS[st.dir] || 0` 将数字方向索引 0..3 映射为字符串 `'down'/'left'/'right'/'up'`，随后 `drawSheet` 乘单元格得到 `NaN` 源坐标，玩家精灵完全无法绘制；并发现 `drawSheet` 行列映射转置（精灵表为「行=方向、列=帧」）与特效未逐帧切图。修复为 `dir = clamp(floor(Number(st.dir)||0),0,3)` + `sx=frameIdx*cell, sy=row*cell`，FX 按 96px 单元格逐帧绘制。`validate_miniprogram.mjs` 新增 4 方向 × 4 帧 = 16 组源矩形越界与覆盖断言防回归。
- **画幅铺满**：`app.json`/`index.json` 启用 `navigationStyle: custom` 去掉导航栏；按 `windowHeight / 648` 自适应扩展逻辑视口宽度 `viewW = max(1152, ceil(windowWidth / scale))`，同步扩展 `SIM.GAME.WIDTH`、`BOUNDS.right`、`BOSS.BOUNDS.right`，地图按 `viewW` 铺瓦片并镜像补家具，HUD/套组栏/菜单/三选一/结算全部按 `viewW` 居中或铺满，canvas `100%×100%`，消除黑边。
- **三种操作模式**：`floating`（活动摇杆）、`fixed`（左下固定摇杆）、`dpad`（左下四方向键，支持多点触控对角），物理尺寸固定不随画布缩小；设置存 `wx.setStorageSync`（`storage.setControlMode`），菜单与战斗中均可一键切换并弹提示。
- **导师机动性**：`GAME.BOSS.SPEED` 28→40（+43%），`BOSS.BOUNDS` 由 `{260..892, 150..320}` 扩至 `{140..1012, 126..420}`（横 +38%、纵 +73%），巡游轨迹 `190+sin*55`→`260+sin*120`；12 种子平衡压测高反应中位 149s、普通 74s，仍在可玩区间。
- **验证与发布**：46 单测 + 12 E2E + H5 build + 小程序 `build_miniprogram.mjs` / `validate_miniprogram.mjs`（63 纹理、四态、16 帧、3 操作模式、宽视口命中）+ JS/JSON 语法全过；`packOptions.ignore` 补 `node_modules`。小程序试用版已由用户发布，本轮改动需在预览面板右上角「分享」→「更新」重新发布；H5 公网链接仍为迭代七版。

### 迭代九：吃补给 / 受击幽默台词气泡
- **台词表（`src/config/quotes.ts`）**：新增 `PICKUP_QUOTES`（5 种补给 × 3 句学生吐槽，如冰美式「冰美式下肚，跑得比周报还快」）、`HIT_QUOTES`（14 招 × 3 句导师补刀，如 DDL「DDL 不认抢救，只认截图」、改回第一版「上一版好，至少上一版还有血」），全部 ≤20 字适配手机气泡。`REACTION_DURATION = 2.0s`。
- **精确来源绑定（`Simulation.ts`）**：`Projectile` 增 `attackId`，`spawnWave` 写入；`applyDamage(amount, source?)` 在 5 条致伤路径（弹幕、区域爆发、灼烧、贴身光环、区域伤害）传入实际招式 id；拾取传入 `PickupKind`。新增 `ActiveReaction`（speaker / source / label / icon / color / text / remain）随 `SimEvent.reaction` 与 `snapshot().activeReaction` 同步，按 id 从对应台词表随机抽取；无敌/护盾挡伤不弹补刀。
- **双端渲染**：H5 `PlayScene.drawReaction()` 与小程序 `renderer.js` 均在玩家上方绘制跟随气泡，标注「我 · 道具名」或「导师 · 招式名」、对应图标与主题描边，2 秒淡出；文本用 `textStyle(..., resolution: 3)` 保证中文清晰。
- **验证与发布**：typecheck 0、54 单测（新增 8 项台词覆盖与来源断言）、13 E2E（新增气泡用例）、H5 build、小程序 build/validate（含气泡图标绘制断言）与 JS/JSON 语法全过。本轮改动仅在本地，H5 公网与小程序试用版均未覆盖，需用户确认后发布/在面板点「更新」。

### 迭代十：商业化入口（复活 / 刷新补给）与排行榜
- **模拟层（`Simulation.ts`）**：新增 `allowRevive`（默认 false，保持旧测试与纯玩法行为）、`reviveLeft=1`、`refreshLeft=2`、`reviveOffer` 与 `revive()` / `declineRevive()` / `refreshSupplies()`。精神归零且启用复活时冻结模拟并发 `revive_offer`；复活回 60% 精神、全屏清弹、2.5s 无敌 + 1.2s 免打扰、清预警与待发波次，时间与难度不回退；刷新补给全屏清弹并在玩家 85–155px 内刷 2 个补给（首个固定精神/冷静），发 `supply_refresh`。新增 `tests/commercial.test.ts` 5 用例。
- **广告抽象与合规降级**：小程序 `miniprogram/game/ads.js` 与 H5 `src/systems/AdProvider.ts` 均预留激励视频接口（`revive` / `refresh` 两个广告位 ID，正式小程序开通流量主后填入即生效，按 `isEnded` 发放奖励）；未配置时返回 `demo=true` 免费体验资格，界面明确标注「免费体验 / 未开通广告」，不伪装播放广告。试用版与 H5 当前均无真实广告收益。
- **排行榜（小程序）**：`miniprogram/game/leaderboard.js` 实现本机 Top10 成绩（生存时间 / 称号 / 受击 / 清弹），菜单新增入口、独立排行榜页明确标注「本机排行榜 · 云端未开启」。云服务激活确认弹窗被取消（`useLocalImplementation: true`），按规则转本地实现；需用户重新确认开通云服务后，才能升级为「全服排行榜」（H5 与小程序云环境隔离，不互通）。
- **双端交互**：小程序 `renderer.js` 新增 `revive` / `leaderboard` 两态与刷新、排行榜、复活、放弃按钮；H5 `PlayScene.ts` 新增右下角刷新按钮（`R` 键同效）与复活弹窗。`validate_miniprogram.mjs` 扩至 6 渲染态 + 广告降级/真实回调 + 排行榜排序断言；新增 `e2e/commercial.spec.ts` 2 用例。
- **验证**：typecheck 0、59 单测、15 E2E、H5 build、小程序 build/validate 与 JS/JSON 语法全过。改动仅在本地，H5 公网为迭代七版，小程序试用版需在应用卡「分享」→「更新」重新发布。

### 迭代十一：抖音小游戏工程与上架材料包（个人主体 · 纯 IAA）
- **路径选择**：用户确认走「个人主体 · 抖音小游戏 · 纯广告（IAA）」，软著尚未办理；抖音个人主体认证与小游戏创建均 0 元，纯广告免版号，软著为上线硬门槛。
- **抖音工程（`douyin/`）**：`game.js` 入口 + `game.json`（`deviceOrientation: landscape`）+ `project.config.json`（appid 占位）+ `package.json`（CommonJS）。复用 `tools/mp-entry.ts` 经 esbuild 生成的 `game/sim.js`、同步 `miniprogram/game/renderer.js` 并仅将离屏画布创建切到 `adapter.createOffscreenCanvas()`；63 PNG + 9 WAV 逐文件复制（规避 Windows 中文路径 `fs.cpSync` 崩溃）。`tools/build_douyin.mjs` 一键同步。
- **平台适配层（`douyin/game/`）**：`adapter.js` 统一 `tt.*` API；`ads.js` 接 `tt.createRewardedVideoAd`，按 `onClose(res.isEnded)` 发奖，未配置 `adUnitId` 时返回 `demo=true` 免费体验；`audio.js`/`storage.js`/`leaderboard.js` 切 `tt` 存储与音频；`compliance.js` 为独立合规叠加层（《健康游戏忠告》逐字对齐抖音官方示例、适龄提示 12+、首次进入隐私与实名防沉迷确认，官方实名接入点集中于 `ensurePlatformCompliance()`，不虚构 API）。
- **提审材料包（`douyin/submit/`）**：`软著申报指南.md`（官方 0 元、最长 60 日、名称一致性、2026-03-15 新增「未使用 AI 开发」承诺风险需本人如实判断）、`软著_源程序.pdf` + `软著_操作说明书.pdf`（可直接上传；29 源文件 7035 行 141 页 → 前 30 + 后 30 页共 60 页、每页 50 行，说明书 4 页含 7 张实机截图）、同源 `.txt`/`.md`、`软著_申请表填写对照表.md`（948 字主要功能成稿、2026-03-15 手抄承诺与 AI 承诺风险）、`自审自查报告_草稿.md`、`抖音提审与备案清单.md`。`tools/gen_copyright_docs.mjs` 与 `tools/gen_copyright_pdfs.py` 可重新生成。
- **验证**：新增 `tools/validate_douyin.mjs`，46 项全过（配置、63 纹理引用、JS 语法、无 wx/DOM 残留、合规文案逐字匹配、广告 demo 降级、模拟 `tt` 环境冷启动→同意→开局→摇杆移动→60 帧主循环）；原有 typecheck 0、59 单测、15 E2E、H5 build 均不回归。
- **边界与待办**：已交付可直接导入抖音开发者工具的工程与材料；主体实名、软著提交、备案人脸核验、后台提审/发布必须由用户本人完成。提审前须补齐 `ensurePlatformCompliance()` 的官方实名/防沉迷接入与流量主广告位 ID。

### 迭代十二：大摇杆与 H5 displayScale 乘除方向根因修复
- **根因**：H5 `PlayScene.joystickScale()` 把 Phaser `scale.displayScale.x` 当作「逻辑→CSS」比例做除法，但 Phaser 3.90 定义为 `baseSize / canvasBounds`（即「CSS→逻辑」）。在 844×390 横屏手机上 `displayScale≈1.6615`，旧代码 `68 / 1.6615 = 41` 逻辑像素，经画布 0.602 缩放后实际仅约 24.6 CSS px 半径（直径 49px）；迭代七放大后仍只有约 32 CSS px（直径 64px）。旧 E2E 断言 `cssRadius = (68 / factor) * displayScale` 把错误固化了。
- **修复**：H5 改为 `radius = radiusCss * s`（乘），线宽同乘 `s`；E2E 改为 `cssRadius = m.radius / factor`。三端统一按屏幕短边自适应：半径 `clamp(短边 × 0.22, 88, 128)` CSS px（844×390 屏为 88px，直径 176px）、摇杆头 `0.38R`、满幅行程 `0.68R`、死区 14 CSS px；小程序/抖音四按键由 62px 增至 `clamp(短边 × 0.17, 72, 96)`，边距 38 CSS px 防贴边。摇杆底盘与摇杆头加粗描边、十字辅助线提高辨识度。
- **同步**：`miniprogram/game/renderer.js` 为控件几何唯一源，`tools/build_douyin.mjs` 同步至 `douyin/game/renderer.js`；`miniprogram/pages/index/index.js` 与 `douyin/game.js` 的 `applyViewport` 传 `shortSide`，`updateStick` 改读 `controlGeometry` 的 `deadCss`/`travelCss`。
- **验证**：`typecheck` 0、59 单测、15 E2E、H5 build、`validate_miniprogram.mjs`、`validate_douyin.mjs` 48 项全过；844×390 实机截图 `qa/joystick_large_preview.png` 复核底盘直径 176 CSS px、行程 60 CSS px、摇杆头直径 67 CSS px，无页面错误。发布到公网链接需用户确认后再覆盖。

### 迭代十三：自适应摇杆收档、用户可调设置与正式上线能力
- **摇杆回退到合理尺寸**：迭代十二按短边 22% 放大（844×390 下 176px 直径）过大。新增三端共享 `src/config/controls.ts`，基准改为 `clamp(短边 × 0.145, 44, 68)` CSS px 半径（390px 短边下 56.5px 半径 / 113px 直径，平板/桌面封顶 136px），再由用户档位「小 0.78 / 中 1.0 / 大 1.28」缩放并总夹在 34–88px；四按键边长 `clamp(短边 × 0.13 × k, 44, 84)`。四按键锚点按自身跨度 `1.5×btn + gap` 单独计算，避免贴边/越界。
- **用户可调设置与持久化**：三端统一「活动摇杆 / 固定摇杆（左下角）/ 四按键」与「小 / 中 / 大」；存档新增 `controlMode`、`joystickSize`（`StorageService`、小程序与抖音 `storage.js` 均做白名单校验与默认值回填），设置即时生效并预览实际 CSS 直径。H5 菜单「操作设置」与暂停面板「操作设置」共用 `showSettingsOverlay`（保留按钮只更新高亮，避免重建命中表竞态）。
- **暂停与正式上线能力**：H5 战斗内新增右上角「‖ 暂停」按钮及 `Esc`/`P` 快捷键，暂停面板含继续 / 操作设置 / 玩法说明 / 重开 / 返回主菜单；`visibilitychange` 切后台自动暂停（移除 `blur` 以免与按键恢复竞争），暂停时清零时间累加器并清空触控输入。新增 `src/ui/OverlayMenus.ts`：玩法说明、关于与隐私（8+ 适龄提示、《健康游戏忠告》逐字文案、本地单机隐私说明、0 付费声明）、H5 本机 Top10 排行榜。`index.html` 补 `description`、`robots` 与 `referrer` 元信息。
- **三端同步**：`tools/mp-entry.ts` 导出 `CONTROL_DEFAULTS` / `controlSizing` / `controlGeometry` / `hitDpadButton` / `isControlMode` / `isJoystickSize`；小程序 `renderer.js` 扩展至 9 渲染态（含 `pause`/`settings`/`help`/`about`）与暂停/设置按钮，`pages/index/index.js` 与抖音 `game.js` 同步切后台自动暂停与设置持久化，`tools/build_douyin.mjs` 自动同步渲染器。
- **验证**：`typecheck` 0、59 单测、17 E2E（2.4m 全过）、H5 build、`validate_miniprogram.mjs`、`validate_douyin.mjs` 55 项全过；844×390 实机截图 `qa/ui_*.png` 逐张复核菜单、设置、暂停、排行、关于、帮助与三种操作模式，0 页面错误。

## 明确不做
科研模拟、摸鱼小游戏、逃离实验室、剧情任务、复杂养成、账号体系、商城、内购/支付、联网对战、永久属性。（迭代十起新增广告位接口与本机排行榜；全服排行榜待云服务确认开通。）
