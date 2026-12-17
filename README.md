# NMSL.GAMES · CS 经典 KZ / BHOP / SURF 训练场

基于 Three.js 的在线 CS 经典跳跃游戏（128-Tick 物理），支持电脑键鼠与手机触屏双端游玩，内置多人同图联机、实时聊天与全服 WR 排行榜。

## 玩法与模式

- **KZ 攀爬**（CS GOKZ 规范）：`6.5` 地面加速 / `5.2` 摩擦急停 / `100 AA` / 关闭自动连跳；支持正式 `1` 存点 / `2` 读点 / `3` 回退，贴近铁梯按 `W` 攀爬，平地长跳自动播报 LJ 测距。
- **BHOP / SURF 连跳与滑翔**：BHOP 空中 `A`+左转 / `D`+右转无限加速；SURF 按 `W` 朝坡面方向前进，配合鼠标转向与 `A`/`D` 横移贴住一侧坡面滑行，坡尾离开坡面，全图不限速。
- **通用快捷键**：`Shift` / `C` 蹲跳 · `R` 重开 · `T` 公屏发言 · `G` WR 幽灵回放 · `H` 隐藏其他玩家 · `F` 蝴蝶刀花式转刀。

## 地图列表

| 地图 ID | 模式 | 主题 | 分级 | 说明 |
| --- | --- | --- | --- | --- |
| `bhop_dev_eazy` | BHOP | classic | Tier 1 | 经典新手训练 |
| `bhop_orange_towers` | BHOP | classic | Tier 2 | 橙灰高塔进阶 |
| `bhop_skyway_pro` | BHOP | classic | Tier 3 | 高空竞速赛道 |
| `surf_mesa_sunset` | SURF | sunset | Tier 1 | 大漠夕阳滑翔 |
| `surf_kitsune_neon` | SURF | cyber | Tier 2 | 赛博霓虹光廊 |
| `surf_glacial_zen` | SURF | arctic | Tier 3 | 冰川极光极速 |
| `surf_leviathan_spiral` | SURF | abyss | Tier 5 · 极限 | 利维坦深渊回廊（16 阶段超长直线极限） |
| `kz_pine_valley` | KZ | classic | Tier 1 | 松林山谷 · 风景入门 |
| `kz_monolith_odyssey` | KZ | classic | 巨图 | 巨构天梯 · 10 段史诗攀爬 |

### 极限 SURF 地图：`surf_leviathan_spiral`

后三张 SURF 地图已合并替换为一张超高难度的 **16 阶段 / 15 个存点 / 56 坡** 极限长图，采用独立的 `abyss` 深海日蚀主题与黑青发光坡面：

- **超长深渊直线回廊**：从 `z = 0` 的利维坦巨门起跑，沿 `-Z` 方向连续下降 15 段，终点位于 `z ≈ -77,000u`，路线中心线约 **77,000 Hammer units**，竖直落差 **5,490u**。
- **递进式极限设计**：前段为 3 连坡热身（坡宽 390–430u）；中段逐步拉长连坡链条（最多 6 连坡）并加大横向错位（`±50–72u`）与坡隙（`205–245u`）；后两段仅以两根坡过渡，最后以单根 1360u 长坡冲入终点圣殿。
- **落台与节奏**：所有阶段均为双面 A 字脊坡；每段落在 460u 深的平坦存点平台上，平台宽度由 840u 逐段收紧至 660u，终点平台 920 × 560u。Stage / Finish 可从平台或坡面接触触发。
- **专属场景**：独立天空盒加入冷色星野、地平线日蚀与竖直光裂；玄武岩哨塔、跨路拱肋与起终点巨柱均关闭碰撞，不会卡住滑翔路线；天穹跟随相机，完整覆盖超长路线。

## 目录结构

```text
index.html           页面、HUD 与菜单
src/maps.js          全部地图定义（box / ramp / pillar 构建）
src/main.js          场景、渲染、输入与游戏流程
src/physics.js       128Hz BHOP / SURF / KZ 物理与楔形坡碰撞
src/textures.js      材质、贴图、天穹与坡面几何
src/net.js           多人联机客户端
worker/              Cloudflare Worker 联机房间与 WR 幽灵存储
vendor/              Three.js
```

## 本地运行

项目为纯静态资源，无需构建。使用任意静态服务器（需支持 ES Module）：

```bash
npx serve .
# 或 python -m http.server 8080
```

## 联机服务

`worker/` 为 Cloudflare Worker 服务，提供同图房间 WebSocket、聊天与 WR 幽灵存储。Worker 会自动放行所有合法格式的地图 ID（`/^[a-z0-9][a-z0-9_-]{2,47}$/`），并直接接收前端传入的起点出生坐标（`sx/sy/sz/syaw`），因此后续 PR 仅需在 `src/maps.js` 新增地图即可直接支持联机，无需手动重新部署 Worker。

## 更新日志

### 2026-12-17 · 移除后三张 SURF 并新增 Tier 5 极限长图

- 移除 `surf_amber_aqueduct`、`surf_ultraviolet_zigzag`、`surf_polar_crown`，替换为单张 `surf_leviathan_spiral`（利维坦深渊回廊）
- 新图包含 16 个编号阶段、15 个存点、56 根坡、约 77,000u 中心线路线与 5,490u 落差；坡宽从 430u 收窄至 294u，坡隙由 180u 逐步扩大到 235–245u
- 新增独立 `abyss` 视觉主题、发光坡面/辉光材质、日蚀天空与深渊巨构场景；天空穹顶改为跟随相机（半径 20,000u），完整覆盖超大路线
- 修复地图蓝图半成品导致的模块加载异常：补齐 `surfRun` / `megaLeg` / `linearLeg` / `mainBounds` / `abyssGate` 等构建函数，恢复菜单、地图切换与聊天交互
- 菜单、README 与 Worker `ALLOWED_MAPS` 同步为 9 张地图（2 KZ / 3 BHOP / 4 SURF）

### 2026-12-16 · 重制 3 张 SURF 地图并修复稳定性问题

- 移除旧地图 `surf_lagoon_breeze`、`surf_neon_overdrive`、`surf_frost_spire`，替换为全新路线与场景的 `surf_amber_aqueduct`、`surf_ultraviolet_zigzag`、`surf_polar_crown`
- 联机 Worker `ALLOWED_MAPS`、地图菜单卡片与 README 同步更新为新地图 ID
- 修复切换地图后异步 WR 幽灵请求回写旧地图提示的竞态，并为 `loadMap` 索引增加边界校验
- 修复地图切换时起点/终点装饰材质未释放的问题，修复起点/终点光框逐帧累加位置导致的漂移
- 修复键盘长按重复触发快捷键的问题，并将画质/触屏适配更新从菜单同步路径中移出，避免重复重编译材质
- 修复 SURF 坡道接触被强制标成“离地”后检查点不触发的问题：物理层记录 `physics.rampBlock`，主流程可同时从平地与坡面触发 Stage / Finish
- 三张新 SURF 最终重制为超长版（替代此前 4 段版本）：`surf_amber_aqueduct` 6 段/5 存点/14 坡 S 回环，`surf_ultraviolet_zigzag` 8 段/7 存点/14 坡方形内旋塔，`surf_polar_crown` 8 段/7 存点/19 坡蛇形冰峡；三条路线结构、转向方式与节奏均不同，宽度 420–500u 的直线 A 字坡代替摆线，平台放大到 800–900u，移除会卡落台的默认角柱并放缓末坡落地高度
- 验证：仅使用 `W`/`A`/`D` 与限速鼠标转向（5 rad/s、128Hz）的输入模拟完整通关三张图，用时分别约 40.13s / 46.73s / 54.30s，全部按顺序触发 5/5、7/7、7/7 个检查点并冲线；从三个起点与全部 16 个检查点共 22 个重生点续跑全部通关，无死亡、无跳关；自动审计确认所有存点位置在对应平台内、朝向下一段坡面、主路线无非相邻堆叠冲突

### 2026-12-14 · 新增 3 张 SURF 地图

- 新增 `surf_lagoon_breeze`（环礁绿洲回环 · Sunset · Tier 1，环形回环路线）
- 新增 `surf_neon_overdrive`（霓虹螺旋高塔 · Cyber · Tier 2，7 段下降方形螺旋）
- 新增 `surf_frost_spire`（冰峡分岔速降 · Arctic · Tier 3，双线分岔汇合 + U 形折返）
- 联机 Worker `ALLOWED_MAPS` 同步放行新地图 ID
- 菜单地图数量与文案更新为 11 张地图（6 张 SURF）
- 新增本 README 文档
