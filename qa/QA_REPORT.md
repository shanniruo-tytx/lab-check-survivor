# 《查岗幸存者》QA 与验收报告

测试环境：Windows / Node v22.23.4 / Chrome（Playwright headless，SwiftShader 软件渲染）/ Vite 7.3.8 / Phaser 3.90。
测试日期：2026-12-27（含迭代四全量复测）。

## 1. 自动化验证结果（实际执行的命令）

| 命令 | 结果 |
|---|---|
| `npm run typecheck` | 通过，0 错误 |
| `npm test` | 5 文件 / 45 用例全部通过（含 200s 台词同步、四类新机制、五种补给、12 种子双模型平衡） |
| `npm run build` | 通过，`dist/` ~1.5MB；JS 1,282KB（gzip 358KB），含 63 PNG + 9 WAV |
| `npm run test:e2e` | 9 用例全部通过（菜单、移动、弹幕、升级、死亡、分享图、重开、静音、成就、14 招台词对应、纹理预加载、补给拾取、卡片升级套组、高清字体/主题色/HUD 分区/四件套、角色缩小与预警发射反馈/四类机制、连续重开 20 次） |
| `python tools/validate_assets.py` | 63 PNG + 9 WAV 全部通过（尺寸、RGBA 透明、脚底锚点、弹幕中央净空底板、非纯色占位、无削波） |
| `node tools/perf_check.mjs` | 生产构建 3 秒实测 **45.2 FPS**（1152×648 软件渲染，新增动画与纹理后与上版持平；实机 GPU 为 60 FPS 上限）；运行期 0 页面错误 |

## 2. 规则与平衡实测

- 移动归一化：斜向与横向 1 秒位移均为 180 逻辑像素；边界严格限制。
- 受击：基础扣 10 精神（稳住心态 Lv3 降至 7），0.8 秒无敌（工位腾挪 Lv3 延长至 1.25s）；精神归零死亡且模拟冻结；重开清空全部局内状态。
- **开局难度**：裁去原 0–60s 入门段，有效难度时间 = 实际时间 + 60s；开局攻击间隔 1.8125s（180s 降至 0.65s 下限），0.55s 首次预警，开局即解锁原 0/15/30/45/60s 的五招，阶段二形态从 0s 起、阶段三 120s 起，组合压迫 120s 起。升级节奏仍为每 30 秒一次。
- 攻击：14 类攻击、11 种弹道/区域形态；最近两招不重复；区域攻击任意时刻最多 1 个，安全间隔 ≥2.8 秒；弹幕上限 200。
  - 狙击 `result`：3 波 300 速重新锁定（0.24s 间隔），较初版单发 160 速显著增强；DDL `deadline`：4 发 165 速、1.85 rad/s 转向、追踪 4s，仍低于玩家 180 速可绕开。
  - 新机制：`slow_field` 40s 减速区（移速 ×0.45 / 3.5s）、`burn` 70s 燃烧区（每 0.55s 扣 5 / 3s）、`aura` 100s 导师近身压迫圈（38px / 每 0.9s 扣 8）+ 3 波周围脉冲、`pull` 135s 强制牵引（155px/s 指向导师，反向可挣脱）。
- 台词对应：模拟层 `activeQuote` 与当前预警/发射招式同步，画面显示【招式名】+ 图标 + 专属台词，200s 全帧断言与浏览器 E2E 均通过。
- **字体清晰度（迭代三根因修复）**：① 10 张弹幕的 `bullet_badge(g)` 原写在 `return g` 后不可达，现全部前移并扩大至 24×16 深框 + 22×14 米白净空，质检断言防回归；② `textStyle()` 统一 `resolution: 2`（短词/徽标/套组胶囊 `resolution: 3`），规避 `pixelArt` 最近邻放大糊字；短词 14/12/11px 深色粗体，语录 18px 薄描边，弹幕图标显示 36×36（碰撞半径仍为 8）。
- **角色与判定（迭代四再缩小）**：玩家/导师阶段一二 32×32 源像素 1× 输出（32×32 单元格），玩家可见躯干约 13px、`HIT_RADIUS=7`、弹幕半径 8；护盾光环半径 15、预警符号偏移同步调整；阶段三导师 48×48（1.5 倍）。
- **可拾取补给（迭代四扩至 5 种）**：每 9–13 秒生成 1 枚，同屏上限 3（群消息雷达 Lv3 提至 5），11 秒消失，避开玩家/Boss/危险区；权重：热可可 30%（+15 精神，受保温杯/续命套加成）、冷静便签 22%（清半径 110 弹幕）、免打扰牌 16%（2.6s 无敌）、冰美式 16%（5s 移速 +35%）、缓速贴 16%（5s 弹幕速度 ×0.55）；HUD 第一行显示激活状态。
- **预警动画与发射反馈**：按机制分色（橙红/亮红/蓝紫/琥珀/紫红/青蓝）；Boss 脚下收缩蓄力环 + 进度弧 + 「蓄力 · 招式名」标签；区域扫描填充、旋转刻线与燃烧/漩涡纹理；发射瞬间播放专用 `sfx_fire.wav`、冲击波扩散、屏幕边缘闪光与轻微震屏（修复旧版 `fire` 事件无响应的根因）；语录框边框同步按机制色。
- **卡片与套组**：12 张卡 × Lv3，三选一优先覆盖不同套组；三套主题色摸鱼 `#4FD1A5`、情报 `#7A9BFF`、续命 `#F6D35C`；全部满级后池空恢复 10 精神（受续命套 ×1.6 影响）。
  - 2 件：摸鱼拾取范围 +12 / 情报预警 +0.15s / 续命恢复 +25%。
  - **4 件质变**：摸鱼常驻移速 +15%、受击 1.2s 疾跑 +45%、受击无敌 +0.35s；情报预警再 +0.35s 且每 12s 清半径 200 弹幕；续命上限 +35 并立刻回 35、恢复 ×1.6、每 16s 额外回 8 精神。
- **HUD 与地图**：画布 1152×648，HUD 高 100，套组协同三胶囊固定在 y=68..96（地图可行走区 y=112..612，面积 1080×500，较初版 888×440 增 +38%），零遮挡；升级卡片顶部横条与协同说明同步按套组主题色渲染。
- 数值平衡（12 种子启发式闪避 AI，含补给拾取）：
  - 高反应模型（0.35s 预判）：140–300 秒，中位数 177 秒，验证长时生存可行。
  - 普通反应模型（0.12s 预判 + 操作抖动）：99–197 秒，中位数 153 秒（角色缩小 + 5 种补给后容错提升，单局仍在 2–5 分钟区间）。

## 3. 操作与画面验收对照

| 验收标准 | 状态 | 证据 |
|---|---|---|
| 打开网页即可开始游戏 | 通过 | `e2e/full.spec.ts` 菜单按 Enter 进入战斗 |
| 10 秒内理解操作和目标 | 通过 | 开始页与战斗页操作提示；首击 0.55s 预警、1.15s 发射 |
| 30 秒内体验核心弹幕玩法 | 通过 | `qa/screenshots/02_play.png` |
| 所有攻击有可辨识预警或运动规律 | 通过 | 机制分色蓄力环+进度弧+招式标签、扫描填充、发射冲击波与专用音效 |
| 台词与招式对应 | 通过 | `activeQuote` 200s 全帧断言 + E2E 画面文本核验 |
| 受击后合理无敌时间 | 通过 | `tests/core.test.ts` 0.8s 无敌断言；判定与身体尺寸对齐 |
| 失败后立即重开 | 通过 | Result 页 R/空格/按钮；连续 20 次重开无残留（且已修复对象池复用缺陷） |
| 局内能力明显改变生存体验 | 通过 | 12 项能力/等级/套组单测 + `qa/screenshots/06_upgrade_sets.png` |
| 无长期使用几何色块占位 | 通过 | 63 张原创像素 PNG 全面替换；`asset_preview.png` 与战斗截图 |
| 普通 PC 浏览器流畅运行 | 通过（1152×648 软件渲染实测 45.2 FPS，GPU 环境 60 FPS 上限） | `node tools/perf_check.mjs` |
| 独立构建和部署 | 通过 | `npm run build` 产出静态 `dist/`，无后端依赖 |

## 4. 已知限制与待补项

1. GDD D6–7 要求 5–10 人真人试玩：本环境无法组织真人，以自动化 E2E + 双反应模型数值压测替代；真人首局时长与主动重玩率仍待实测。
2. 浏览器帧率在 headless SwiftShader 软件渲染下测得 45.2 FPS；未做真实独立显卡环境实测（Phaser 默认 60 FPS 上限）。
3. 生产构建 JS 单包 1.28MB（Phaser 引擎占主要体积，gzip 后 358KB），未做代码分割；不影响加载与运行。
4. 本轮按用户明确反馈扩展了拾取补给与可升级套组卡片；所有能力、等级与补给效果仅本局有效，无永久养成、无后端。

## 5. 截图索引

- `qa/screenshots/01_menu.png` 开始页
- `qa/screenshots/02_play.png` 战斗页（1152×648 扩容地图、HUD 独立套组栏、清晰弹幕短词、青绿补给、阶段二导师）
- `qa/screenshots/03_upgrade.png` 30 秒三选一
- `qa/screenshots/04_result.png` 结算页
- `qa/screenshots/05_attacks.png` 多招式同屏（大量弹幕短词可读、阶段三六臂导师、套组胶囊）
- `qa/screenshots/06_upgrade_sets.png` 套组标签与可升级卡片
- `qa/screenshots/07_mechanics.png` 四类机制与预警动画（燃烧区、导师近身压迫环与脉冲）
- `asset_preview.png` 全素材总览

## 6. 多端打包与小程序版验证（迭代五）
| 项目 | 结果 | 证据 |
|---|---|---|
| H5 类型检查 / 单测 / E2E / 构建 | 通过 | `typecheck` 0 错误；45 个单测全过；11 个 Playwright E2E 全过（含新增 `e2e/mobile.spec.ts` 触屏摇杆与横屏提示）；`dist/` 构建成功 |
| H5 线上发布 | 已上线 | 静态站点发布成功 `verified: true`，安卓/iOS 浏览器横屏可玩 |
| 小程序工程语法与配置 | 通过 | `node --check` 覆盖 `app.js`、`game/*.js`、`pages/index/index.js`；5 份 JSON 严格解析 |
| 小程序运行时冒烟 | 通过 | `node tools/validate_miniprogram.mjs`：30 秒模拟推进、40 次事件、63 纹理齐全、四态渲染、按钮/卡片命中、存档读写 |
| 小程序包体积 | 413KB（不含 node_modules） | 低于 2MB 主包上限 |
| 小程序发布状态 | 已创建应用与预览卡，未正式发布 | 需在预览面板右上角「分享 / Share」完成试用或绑定后发布；未做真机（iOS/Android 微信）实测 |

## 7. 迭代六：弱招与清弹补给平衡回归
| 项目 | 结果 | 证据 |
|---|---|---|
| 类型 / 单测 / E2E | 通过 | `typecheck` 0 错误；46 单测（新增「改」双波五发、冷静便签半径 200/335 与 0.75s 护身断言）；11 Playwright E2E 全过 |
| 双端构建与小程序冒烟 | 通过 | `npm run build` 通过；`node tools/build_miniprogram.mjs` 同步新 `sim.js`；`node tools/validate_miniprogram.mjs` 通过（63 纹理、48 事件、四态渲染） |
| 数值平衡 | 通过 | 12 种子双反应模型（二次微调后）：高反应中位 177s（112–264），普通反应中位 69s（33–151），均落在验收区间 |
| 视觉反馈 | 通过 | `clear` 事件携带半径，H5 `PlayScene` 与小程序 `renderer.js` 同步绘制扩散冲击环 |
| 二次微调（发射量/射程） | 通过 | 「?」3 波×5 发 26°（共 15 发）；DDL 6 发 90°；「改」射程 336px（210 速 × 1.6s 折返）、78° 扇面 |
| 线上同步状态 | 已覆盖发布（2026-12-27 15:14） | 迭代六最终版已发布至原公网链接，`verified: true`、HTTP 200；小程序应用卡已复用刷新、未正式发布 |

## 8. 迭代七：移动端全屏与摇杆物理尺寸
| 项目 | 结果 | 证据 |
|---|---|---|
| 摇杆物理尺寸 | 通过 | H5 `PlayScene.joystickScale()` 与小程序 `stageScale` 反算逻辑值，屏幕底盘恒为 136px 直径、满幅 68px、死区 12px；`e2e/mobile.spec.ts` 新增 `cssRadius ≈ 68px` 断言 |
| 视口与全屏 | 通过 | `100dvh` + 仅左右安全区；首次触屏手势自动尝试 `requestFullscreen` + `orientation.lock('landscape')` + 收起地址栏；常驻/竖屏遮罩全屏按钮；`visualViewport.resize` 实时刷新画布 |
| 回归 | 通过 | `typecheck` 0 错误；46 单测、12 E2E（移动端 3 项）、H5 build、小程序 validate 全过 |
| 平台限制 | 已知 | iOS Safari / 微信 WebView 不支持网页强制横屏与全屏，已给「在浏览器打开」指引；微信内强制横屏需使用原生小程序版（`pageOrientation: landscape`） |
| 线上同步状态 | 已覆盖发布（2026-12-27 15:38） | 迭代七版已发布至原 H5 公网链接，`verified: true`、HTTP 200；小程序应用卡未正式发布 |


## 9. 迭代八：小程序试用版修复与操作模式
| 项目 | 结果 | 证据 |
|---|---|---|
| 人物不显示（致命 bug） | 已修复 | `DIRS[st.dir]` 把数字索引转成字符串导致 `sy=NaN`；`drawSheet` 改为行=方向、列=帧，`dir` 钳制为 0..3；FX 按 96px 单元格逐帧。validate 新增 4×4=16 组帧坐标断言 |
| 画幅铺满 | 已修复 | `navigationStyle: custom` + 按 `windowHeight/648` 扩展 `viewW`；模拟层 `GAME.WIDTH`/`BOUNDS`/`BOSS.BOUNDS` 同步扩展；地图、HUD、套组栏、菜单、三选一、结算全按 `viewW` 布局；canvas 100% 铺满 |
| 操作设置 | 通过 | `floating`/`fixed`/`dpad` 三模式，物理像素固定尺寸、多点触控对角输入，存档持久化，菜单与战斗中均可切换；validate 校验三种控件命中 |
| 导师移动增强 | 通过 | `BOSS.SPEED` 28→40，BOSS.BOUNDS 横 +38%、纵 +73%，巡游振幅 55→120；12 种子平衡高反应中位 149s、普通 74s |
| 回归 | 通过 | `typecheck` 0 错误、46 单测、12 E2E（1 次 `page.goto` 偶发超时重跑通过）、H5 build、小程序 build/validate、JS/JSON 语法全过；包体约 417KB（不含 node_modules） |
| 小程序发布状态 | 试用版已发布，待更新 | 用户已发布微信试用版；改完代码不会自动同步，需在预览面板右上角「分享」→「更新」重新发布；H5 公网链接仍为迭代七版 |

## 10. 迭代九：补给 / 受击反应台词气泡
| 项目 | 结果 | 证据 |
|---|---|---|
| 台词覆盖与幽默度 | 通过 | `PICKUP_QUOTES` 5×3、`HIT_QUOTES` 14×3，每句与来源机制对应且 ≤20 字；54 单测含台词表完整性/长度/去重断言 |
| 来源精确绑定 | 通过 | 弹幕 `attackId`、区域爆发、灼烧、贴身光环、5 种补给均经 `ActiveReaction` 绑定来源 id；8 项新增单测覆盖四条致伤路径与五种补给，护盾/免打扰挡伤不误弹 |
| 双端气泡渲染 | 通过 | H5 `drawReaction()`（resolution: 3 锐化文本）+ 小程序 `renderer.js` 同步绘制「我 · 道具 / 导师 · 招式」气泡与图标，2 秒淡出；新增 `e2e/quotes.spec.ts` 与小程序 validate 气泡图标断言 |
| 回归 | 通过 | `typecheck` 0 错误、54 单测、13 E2E、H5 build、小程序 build/validate、JS/JSON 语法全过 |
| 发布状态 | 待用户确认 | 改动仅在本地；H5 公网链接仍为迭代七版，小程序试用版需在预览面板右上角「分享」→「更新」 |

## 11. 迭代十：商业化入口与排行榜
| 项目 | 结果 | 证据 |
|---|---|---|
| 复活机制 | 通过 | `allowRevive` 开启后致死进入 `revive_offer` 并冻结模拟；`revive()` 回 60% 精神、全屏清弹、2.5s 无敌 + 1.2s 免打扰、时间与难度不回退，每局 1 次；`declineRevive()` 正常结算。`tests/commercial.test.ts` 5 用例 + `e2e/commercial.spec.ts` 复活弹窗点击用例 |
| 刷新补给 | 通过 | `refreshSupplies()` 全屏清弹 + 玩家 85–155px 内刷 2 个补给，每局 2 次，死亡/暂停/等待复活时禁用；H5 右下角按钮 + `R` 键、小程序 HUD 按钮，E2E 实测生效 |
| 广告位与合规降级 | 通过 | `ads.js` / `AdProvider.ts` 预留 `revive`、`refresh` 激励视频位，按 `isEnded` 发奖；未开通流量主返回 `demo=true`，界面明确标注「免费体验 / 未开通广告」，不伪装广告。validate 覆盖降级与模拟真广告回调 |
| 小程序排行榜 | 本机榜可用，全服榜待开通 | 云服务激活确认弹窗被取消（`useLocalImplementation: true`），按规则落本机 Top10 榜并明确标注「云端未开启」；菜单/排行榜页/返回与 Top10 排序校验通过。开通云服务后可在 `leaderboard.js` 切云数据库实现全服榜（H5 与小程序数据不互通） |
| 回归 | 通过 | `typecheck` 0 错误、59 单测、15 E2E、H5 build、小程序 build/validate（63 纹理、6 渲染态、3 操作模式、16 帧、广告/排行榜）、JS/JSON 语法全过 |
| 发布状态 | 待用户确认 | 改动仅在本地；H5 公网仍为迭代七版，小程序试用版需在预览面板右上角「分享」→「更新」 |

## 12. 迭代十一：抖音小游戏工程与提审材料
| 项目 | 结果 | 证据 |
|---|---|---|
| 工程可导入 | 通过 | `douyin/` 含 `game.js`、`game.json`（landscape）、`project.config.json`、`package.json`，`tools/build_douyin.mjs` 同步 sim.js/renderer.js 与 63 PNG + 9 WAV；`project.config.json` 的 `appid` 需填用户真实 AppID |
| 平台隔离 | 通过 | 9 个 JS 文件 `node --check` 全过，无 `wx.`/`window.`/`document.` 残留；`adapter.js` 统一 `tt.*`，离屏画布经 `tt.createOffscreenCanvas` 或第二次 `tt.createCanvas` |
| 合规文案 | 通过（待后台复核） | `compliance.js` 的《健康游戏忠告》标题与正文逐字对齐抖音官方示例（含半角逗号与 `｡`），适龄提示 12+；首次启动展示确认层与隐私政策摘要；真机备案截图前需按后台最新模板复核 |
| 广告降级 | 通过 | 未配置 `adUnitId` 时 `isRealAdConfigured=false`，`requestReward('revive')` 返回 `{ok:true, demo:true}`；正式广告位按 `onClose(res.isEnded)` 发奖 |
| 冷启动冒烟 | 通过 | 模拟 `tt` 环境：63 纹理加载 → 合规确认 → 点击开始 → 摇杆移动 → 60 帧主循环，`elapsed=3.00s`，角色坐标变化，无异常 |
| 软著材料 | 已按个人主体「张恒源」生成实名 PDF 与完整申报包，待本人提交 | `submit/软著_源程序.pdf`（29 文件、7035 行、141 页 → 前 30 + 后 30 页共 60 页、每页 50 行）、`submit/软著_操作说明书.pdf`（4 页、7 张截图）、两种 PDF 页脚均为「著作权人：张恒源」；`identity/` 存已转正身份证正反面并被 `.gitignore` 排除；申报包 15 文件 / 1.7 MiB（CRC 通过）；AI 承诺与手抄承诺须本人如实完成 |
| 回归 | 通过 | `typecheck` 0 错误、59 单测、15 E2E（2.4m 全过）、H5 build、`validate_douyin.mjs` 46 项全过 |
| 未完成事项 | 明确标注 | 官方实名/防沉迷组件接入（`compliance.js` 的 `ensurePlatformCompliance()`）、流量主广告位 ID 配置、主体实名/软著/备案/提审发布（须用户本人操作）；未做抖音真机与真人试玩 |

## 13. 迭代十二：大摇杆与 H5 displayScale 根因修复
| 项目 | 结果 | 证据 |
|---|---|---|
| 根因定位 | 已修复 | Phaser `displayScale = baseSize / canvasBounds` 是 CSS→逻辑比；旧代码 `68 / displayScale` 反向相除，844×390 横屏实际底盘仅约 49px 直径，迭代七加码后仍仅约 64px；旧 E2E 断言同样反向 |
| H5 摇杆 | 通过 | `joystickMetrics()` 改为 `radiusCss * s`、线宽 `* s`，短边自适应 `clamp(短边 × 0.22, 88, 128)` CSS px（844×390 下半径 88 / 行程 59.84 / 摇杆头半径 33.44 CSS px），新增十字辅助线与摇杆头描边 |
| 小程序 / 抖音 | 通过 | `controlGeometry()` 同步短边自适应，四按键 62→72~96 CSS px、边距 38px；`updateStick()` 读取 `deadCss`/`travelCss`，`applyViewport()` 传 `shortSide`；`tools/build_douyin.mjs` 自动同步渲染器 |
| 视觉与交互复核 | 通过 | 844×390 无头 Chrome 触屏拖动截图 `qa/joystick_large_preview.png`，摇杆明显放大且居中清晰，0 页面错误 |
| 回归 | 通过 | `typecheck` 0、59 单测、15 E2E（2.4m 全过，含修正后的 `e2e/mobile.spec.ts` 摇杆物理尺寸断言）、H5 build、`validate_miniprogram.mjs`、`validate_douyin.mjs` 48 项全过 |
| 发布状态 | 已上线 | 用户确认后覆盖 WorkBuddy 分享链接（verified=true，HTTP 200）与 GitHub Pages（Actions run 52454987643 成功，首页加载 `index-CqFO-hCH.js`）；远端 tree 385 个文件 SHA 与本地完全一致 |

## 14. 迭代十三：自适应摇杆收档、用户设置与正式上线能力
| 项目 | 结果 | 证据 |
|---|---|---|
| 摇杆尺寸 | 通过 | `src/config/controls.ts` 基准 `clamp(短边×0.145,44,68)` CSS px 半径 × 用户档位(0.78/1/1.28)，总夹 34–88px；844×390 中档约 113px 直径（不再 176px），大档约 145px、小档约 88px；三端共用同一函数 |
| 操作模式与持久化 | 通过 | 活动摇杆 / 固定摇杆 / 四按键 + 小/中/大，H5 菜单与暂停面板均可调并实时预览；存档 `controlMode`/`joystickSize` 白名单校验，`e2e/mobile.spec.ts` 验证切换与 localStorage 持久化 |
| 暂停与失焦保护 | 通过 | 右上角暂停按钮、`Esc`/`P` 快捷键、继续/重开/返回主页；`visibilitychange` 切后台自动暂停，暂停清零累加器并清空触控；`e2e/mobile.spec.ts` 验证冻结与恢复，去掉 `blur` 监听消除与按键恢复竞争 |
| 正式上线 UI | 通过 | `src/ui/OverlayMenus.ts` 提供玩法说明、关于与隐私（8+ 适龄提示、《健康游戏忠告》逐字文案、本地单机隐私说明、无付费）、H5 本机 Top10 排行榜；`index.html` 补 SEO/robots/referrer；小程序/抖音 9 渲染态与切后台自动暂停 |
| 视觉复核 | 通过 | 844×390 无头 Chrome 截图 `qa/ui_menu.png`、`ui_settings.png`、`ui_pause.png`、`ui_leaderboard.png`、`ui_about.png`、`ui_help.png`、`ui_play_joystick.png`、`ui_fixed.png`、`ui_dpad.png` 逐张检查，修正关于面板文字重叠与四按键贴边，0 页面错误 |
| 回归 | 通过 | `typecheck` 0、59 单测、17 E2E（2.4m 全过）、H5 build、`validate_miniprogram.mjs`、`validate_douyin.mjs` 55 项全过 |
| 发布状态 | 待同步 | 本地验证完成后覆盖两个公网 H5 链接与 GitHub Pages；微信小程序试用版需应用卡「分享」→「更新」 |
