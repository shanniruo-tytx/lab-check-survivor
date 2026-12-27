# 美术资源清单与来源记录

全部素材由 `tools/generate_assets.py` 与 `tools/pixel.py` 逐像素原创生成，
无外部商业素材、无 AI 生成图切片误差、无水印、无烘焙中文文字。
授权：本项目原创，可自由用于本游戏及其发布物（CC0）。
源网格保存在 `assets/source/`，游戏运行资源保存在 `public/assets/`。

视觉依据：`input_docs/art_reference.png`（总览参考，非直接切片使用）。
色板依据：`input_docs/GDD.md` 第5节。

| 文件 | 源网格 | 输出倍数 | 说明 |
|---|---|---|---|
| `player_walk.png` | 128x128 | 1x | 32x32 源格 4方向×4帧，脚底锚点 y=30，1x |
| `player_idle.png` | 32x128 | 1x | 32x32 源格 4方向待机，1x |
| `boss_p1.png` | 128x128 | 1x | 32x32 源格导师阶段1 4方向×4帧，1x |
| `boss_p2.png` | 128x128 | 1x | 32x32 源格导师阶段2 4方向×4帧，1x |
| `boss_p3.png` | 192x48 | 1x | 48x48 源格六臂完全体 4帧施法，1x（较阶段一二大 1.5 倍） |
| `tile_floor_a.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_floor_b.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_wall.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_wall_top.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_wall_corner.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_door.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_window.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_desk.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_desk_side.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_chair.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_monitor.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_keyboard.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_server.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_ac.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_outlet.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_trash.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_plant.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_box.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_whiteboard.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `tile_cabinet.png` | 16x16 | 3x | 16x16 实验室地砖/家具，3x |
| `bullet_question.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_phone.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_meeting.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_ring.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_clock.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_why.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_paper.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_return.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_at.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_review.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_slow.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_burn.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_aura.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `bullet_pull.png` | 32x32 | 1x | 32x32 高对比机制色弹幕图标，中央浅色净空底板供运行时渲染短词，1x以匹配碰撞半径8 |
| `pickup_cocoa.png` | 32x32 | 1x | 32x32 青绿/蓝紫系可拾取补给图标，无文字，1x |
| `pickup_calm.png` | 32x32 | 1x | 32x32 青绿/蓝紫系可拾取补给图标，无文字，1x |
| `pickup_barrier.png` | 32x32 | 1x | 32x32 青绿/蓝紫系可拾取补给图标，无文字，1x |
| `pickup_haste.png` | 32x32 | 1x | 32x32 青绿/蓝紫系可拾取补给图标，无文字，1x |
| `pickup_slow.png` | 32x32 | 1x | 32x32 青绿/蓝紫系可拾取补给图标，无文字，1x |
| `skill_shield.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_report.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_radar.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_coffee.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_shoes.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_read.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_shift.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_break.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_radar2.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_cap.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_steady.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `skill_thermos.png` | 32x32 | 2x | 32x32 技能图标，无文字，2x |
| `fx_hit.png` | 192x48 | 2x | 48x48 ×4帧特效，2x |
| `fx_shield.png` | 192x48 | 2x | 48x48 ×4帧特效，2x |
| `fx_clear.png` | 192x48 | 2x | 48x48 ×4帧特效，2x |
| `fx_coffee.png` | 192x48 | 2x | 48x48 ×4帧特效，2x |
| `ui_panel.png` | 18x18 | 3x | 18x18 9-slice 可染色按钮底板（切片18px），3x |
| `ui_panel_cream.png` | 18x18 | 3x | 18x18 9-slice 暖灰面板（切片18px），3x |
| `ui_card.png` | 18x18 | 3x | 18x18 9-slice 卡片边框（切片18px），3x |
