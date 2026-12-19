# 🏭 良夜数字孪生展馆（Liangye Digital Twin Pavilion）

[20 套设备界面选样](https://goodnighttt335.github.io/digital-twin-showcase/styles/) · 按 L01–L20 浏览布局，独立切换 8 种材质，支持部件讲解、收藏和并排比较。示例使用预渲染设备与教学数据。


在线体验地址：**https://goodnighttt335.github.io/digital-twin-showcase/**

本仓库为开源工业数字孪生 Agent Skill [digital-twin-pro-skill](https://github.com/goodnighttt335/digital-twin-pro-skill) 的配套在线 3D 实时展厅，所有展品均基于原生 Three.js 与纯函数仿真构建，点击即可在浏览器中免安装体验：

- **01 · 智慧汽车智造园区**：冲压 / 焊装 / 涂装 / 纯电总装四车间、800V 电池包爆炸拆解、导演巡游与三档 LOD（部分高精模型来自 NVIDIA SimReady，遵循 CC BY 4.0 许可）
- **02 · 大水工厂 1.5L 灌装车间**：零外部模型纯程序化建模、60 阀分层拆解、单瓶追踪与缺盖 NG 物理剔除
- **03 · VOLT 自动化集装箱港口**：20 节点单向路网 + 36 台无人集卡 A* 动态调度
- **04 · 未来循环智慧农场沙盘**：风格化微缩沙盘、室内外切换与滴灌水文仿真

### 获取同款开源 Skill
```bash
npx skills add goodnighttt335/digital-twin-pro-skill
```

## 风格画廊

在 #styles 分别选 U1–U6 和 M1–M8。八张 M 系列图是同一组三维示范设备的同机位渲染，数字为示例。界面用 HTML 叠加，复制指令保留两项选择。图像由项目自建几何和 Three.js RoomEnvironment 制作，未使用外部图库。
