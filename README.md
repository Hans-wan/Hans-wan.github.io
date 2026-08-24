# HansWan — 个人作品集

黑白色调（白色为主题）的科技感个人作品集网站，基于 **Vite + Three.js** 构建。
站长 Hanhan Wan（HansWan），OncoVision 首席开发者。

## 运行

```bash
npm install
npm run dev      # 开发环境，默认 http://localhost:5173
npm run build    # 生产构建，输出到 dist/
npm run preview  # 本地预览构建产物
```

## 亮点

- 首页全屏 Three.js 背景：嵌套线框二十面体 + 轨道环 + 散射粒子 + 波形点阵地形
- OncoVision 案例页（`oncovision.html`）：低多边形岩石群，鼠标距离驱动的排斥位移（二次衰减力场 + 弹簧回归）
- 鼠标视差、滚动驱动旋转，标签页隐藏时自动暂停渲染
- 尊重 `prefers-reduced-motion`（静态单帧渲染）
- 黑白单色系统：细分割线、等宽字体标注、描边大字标题
- 滚动渐入动画、阅读进度条、无限滚动 ticker
- Vite 多页构建：`index.html`（首页）+ `oncovision.html`（案例页）

## 自定义

| 想改什么 | 去哪里改 |
| --- | --- |
| 姓名 / 标语 | `index.html` 中 hero 区域 |
| 配色变量 | `src/style.css` 顶部的 `:root` |
| 首页 3D 场景参数（转速 / 密度 / 颜色） | `src/three/scene.js` |
| 案例页岩石参数（数量 / 排斥半径 / 力度） | `src/oncovision-scene.js` 顶部的 `REPEL_RADIUS` / `REPEL_STRENGTH` |
| **作品卡片** | `index.html` 中 `#works` 区块 |

### 替换作品占位内容

`#works` 里每个 `.work-card` 就是一个作品位，复制整个 `<article>` 即可新增：

```html
<article class="work-card">
  <a class="work-link" href="项目链接">
    <div class="work-media"><span class="work-num">W-07</span></div>
    <div class="work-body">
      <h3 class="work-title">项目名称</h3>
      <p class="work-desc">一句话描述。</p>
      <ul class="work-tags"><li>技术栈</li></ul>
      <span class="work-arrow">&#8599;</span>
    </div>
  </a>
</article>
```

想放封面图时，把 `.work-media` 的背景换成 `background-image: url(...)` 或在其中插入 `<img>` 即可（保持 `aspect-ratio: 4/3`）。

## 目录结构

```
portfolio/
├── index.html            # 首页：HansWan 简介 + 作品网格
├── oncovision.html       # OncoVision 案例页：岩石排斥场景
├── vite.config.js        # 多页构建入口
├── public/favicon.svg
└── src/
    ├── main.js           # 首页入口
    ├── oncovision.js     # 案例页入口
    ├── oncovision-scene.js  # 岩石群 + 距离驱动排斥位移
    ├── three/scene.js    # 首页 Three.js 场景
    ├── ui.js             # 共享 UI（渐入 / 进度条 / 年份）
    └── style.css         # 设计系统（全部样式）
```
