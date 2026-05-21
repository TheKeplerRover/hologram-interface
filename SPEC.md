# HOLO — 语音驱动全息投影 MVP

## 项目概述

一个运行在手机浏览器里的单页应用。用户对着麦克风说话，AI识别意图，Three.js实时渲染对应的3D图形，以四格菱形布局输出，放在DIY塑料锥上形成全息投影效果。

---

## 技术栈

- **纯前端**，单个 HTML 文件，无需后端
- **Web Speech API** — 浏览器原生语音转文字（中文）
- **Claude API** — 意图识别，判断用户想显示什么图形
- **Three.js r128** — 3D实时渲染
- **Canvas** — 四格菱形布局输出

---

## 核心流程

```
用户按麦克风说话
  → Web Speech API 实时转文字
  → 先查本地缓存（localStorage）
    → 命中：直接切换图形（零token）
    → 未命中：调用 Claude API 判断意图 → 存入缓存
  → Three.js 切换对应3D图形
  → Canvas 实时渲染四格菱形布局
  → 手机全屏显示，放在塑料锥下方投影
```

---

## 状态机（4个状态）

| 状态 | 触发时机 | 3D表现 |
|------|---------|--------|
| `idle` | 待机 | 粒子球缓慢旋转 |
| `listening` | 按下麦克风 | 粒子球随音量脉冲 |
| `thinking` | 说完话，等AI返回 | 加速旋转 |
| `result` | AI返回结果 | 切换为对应图形 |

---

## 图形库（预制，扩展用）

```
sphere   粒子球
torus    环形体
cube     立方体
dna      DNA螺旋
wave     波形
crystal  水晶
galaxy   星云
```

新增图形：在 `SHAPES` 对象里加key，写对应的 `build[Shape]()` 函数即可。

---

## 四格菱形布局原理

Three.js渲染完一帧后，用 `setViewport` + `setScissor` 把同一个场景渲染四次，分别旋转 0° / 90° / 180° / 270°，放置在屏幕的上下左右四个区域，形成菱形图案。塑料锥四个面各自接收一个方向的光，汇聚成悬浮影像。

---

## 缓存机制

- 每次API调用成功后，将「用户说的话 → 图形名称」存入 `localStorage`
- 下次说类似的话，模糊匹配命中缓存，跳过API调用
- API费用约 $0.0003/次，日常使用可忽略不计

---

## 运行方式

```bash
# 本地开发（麦克风需要localhost或https）
npx serve .
# 访问 http://localhost:3000

# 手机测试（需HTTPS，麦克风才能用）
vercel deploy
```

---

## 待扩展

- [ ] 替换 Web Speech API 为 Whisper（提升中文识别准确率）
- [ ] 增加图形库（火焰、黑洞、心跳波形等）
- [ ] 支持参数控制（"慢一点"、"换个颜色"）
- [ ] Streaming intent detection（边说边判断）