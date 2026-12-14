# NMSL.GAMES · CS 经典 KZ / BHOP / SURF 训练场

基于 Three.js 的在线 CS 经典跳跃游戏（128-Tick 物理），支持电脑键鼠与手机触屏双端游玩，内置多人同图联机、实时聊天与全服 WR 排行榜。

## 玩法与模式

- **KZ 攀爬**（CS GOKZ 规范）：`6.5` 地面加速 / `5.2` 摩擦急停 / `100 AA` / 关闭自动连跳；支持正式 `1` 存点 / `2` 读点 / `3` 回退，贴近铁梯按 `W` 攀爬，平地长跳自动播报 LJ 测距。
- **BHOP / SURF 连跳与滑翔**：BHOP 空中 `A`+左转 / `D`+右转无限加速；SURF 在左侧坡按 `D`、右侧坡按 `A` 贴坡滑翔（不按 `W`），坡尾抬头起飞，全图不限速。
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
| `surf_lagoon_breeze` | SURF | sunset | Tier 1 | 绿洲微风滑翔（新增） |
| `surf_neon_overdrive` | SURF | cyber | Tier 2 | 霓虹超速回廊（新增） |
| `surf_frost_spire` | SURF | arctic | Tier 3 | 霜峰极速之巅（新增） |
| `kz_pine_valley` | KZ | classic | Tier 1 | 松林山谷 · 风景入门 |
| `kz_monolith_odyssey` | KZ | classic | 巨图 | 巨构天梯 · 10 段史诗攀爬 |

### 新增 SURF 地图介绍

- **`surf_lagoon_breeze`（绿洲微风滑翔 · Sunset · Tier 1）**：大漠绿洲夕阳新图，超宽双面沙丘滑道与平缓落差，四段式路线（峡谷起跑 → 交错沙丘 → 日落 -X 长廊 → 圣殿终点），适合新手练习贴坡切边与稳定腾空。
- **`surf_neon_overdrive`（霓虹超速回廊 · Cyber · Tier 2）**：赛博超速新图，V 型霓虹隧道接中央脊线、连续交错 S 弯、沿 +X 高速回廊与双线平行终点坡，考验空中切边节奏。
- **`surf_frost_spire`（霜峰极速之巅 · Arctic · Tier 3）**：极光冰川新图，高落差冰峰俯冲、沿 +X 极光弧线、双线冰脊择道与 1680u 巨型冰坡飞跃，挑战极限航速。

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

`worker/` 为 Cloudflare Worker 服务，提供同图房间 WebSocket、聊天与 WR 幽灵存储。新增地图后需同步更新 `worker/src/index.js` 中的 `ALLOWED_MAPS` 列表。

## 更新日志

### 2026-12-14 · 新增 3 张 SURF 地图

- 新增 `surf_lagoon_breeze`（绿洲微风滑翔 · Sunset · Tier 1）
- 新增 `surf_neon_overdrive`（霓虹超速回廊 · Cyber · Tier 2）
- 新增 `surf_frost_spire`（霜峰极速之巅 · Arctic · Tier 3）
- 联机 Worker `ALLOWED_MAPS` 同步放行新地图 ID
- 菜单地图数量与文案更新为 11 张地图（6 张 SURF）
- 新增本 README 文档
