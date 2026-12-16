# 潮汐前哨 · 海岸基地

纯 Three.js（r170）实现的 2.5D 海岸基地场景，可以框选单位、下达移动命令、旋转和缩放视角。用 Vite 构建。

顶部可以切换盟军和苏军。默认显示盟军，直接打开 [苏军基地](http://127.0.0.1:5173/?faction=soviet) 可进入苏军场景。切换时会重载场景，重置视角、选中状态和车辆位置。

盟军基地右上方海面设有船厂。点击顶部的「船厂」或打开[船厂近景](http://127.0.0.1:5173/?dock)，右键拖动旋转，滚轮缩放。点击「全景」或按 R 返回基地。打开[五轮评审对照页](http://127.0.0.1:5173/tests/e2e/shipyard.html)可将每轮截图与参考图对齐比较。

苏军基地有建造厂、兵营、战车工厂、矿石精炼厂、两座磁能反应炉和五座磁能塔。停机坪上有两辆双炮管重型坦克、两辆单炮管坦克和一辆磁能坦克，精炼厂旁还有两辆履带矿车。左键点选或框选，Shift 加选，右键单击地面移动。未选中单位时，右键单击会调动最近的可到达坦克。

苏军建造厂可以从[正面](http://127.0.0.1:5173/?faction=soviet&yard=front)或[侧前方](http://127.0.0.1:5173/?faction=soviet&yard)进入近景。按住右键拖动旋转，滚轮缩放，按 R 回到基地全景。门前两名工人可点选并移动。周围的四辆运输车和货箱是固定场景物件。近景链接加上 `&quality` 可在本地开启原画质。

## 常用命令

| 命令 | 作用 |
|---|---|
| `npm install` | 安装依赖 |
| `npm run dev` | 开发服务器（http://127.0.0.1:5173/，支持热更新） |
| `npm run build` / `npm run preview` | 生产构建 / 预览构建产物（4173 端口） |
| `npm test` | 单元测试（Vitest） |
| `npm run test:coverage` | 单元测试 + 覆盖率（逻辑模块门槛 80%） |
| `npm run lint` / `npm run format` | ESLint / Prettier |
| `npm run verify` | 构建后检查参考帧像素、着色器源码、交互和阵营切换 |
| `npm run check` | lint + 格式 + 单测覆盖率 + verify，提交前跑这一条 |
| `npm run perf` | 无头帧率基准（需要先 `npm run preview`） |

## 目录结构

```
index.html              页面、样式和工具栏
src/
  entry.js              加载地形和所选阵营的模型，再启动主程序
  main.js               构建世界，组装相机、输入、界面和渲染循环
  engine/kit.js         坐标换算（ground）、几何构件（part/box/tube/beam）、材质缓存、createRandom
  world/                场景构建，模块按 world/index.js 中的顺序执行
    allies.js           盟军模型装配顺序
    soviet/             苏军建筑、动力设备、车队和共用构件
    layout.js           地形、停机坪混凝土、道路、植被辅助函数
    buildings/          厂房外壳（shells）、屋面、配件、动力设备（utilities/）、建筑细部（architecture/）
    vehicles/           底盘（chassis）、车身（bodywork）、车队摆放（fleet）
    ground/             路面、护岸（embankment/）、潮汐地形
    vegetation/         林地、沙丘、灌木、庭院树木
    crew.js             地面人员
    calibration/        对照参考图的标定数据：涂装、截面、外形、编号
    batch.js            把所有网格合并成实例化批次
  render/               材质、烘焙、单位阴影、蒸汽、镜头后处理、逐帧绘制、画质
    shaders/            GLSL；公共片段用 #include <tidal/名字> 引用，由 compose.js 展开
  view/                 相机（camera.js）与轨道相机状态（camera-rig.js）
  input/                指针手势、键盘快捷键
  ui/toolbar.js         底部工具栏
  gameplay/             单位选择与命令（tactics.js）、寻路（navigation.js）
  app/                  帧循环
  debug/                输入日志、性能面板、帧率基准、标定工具（studies.js）
  data/                 标定用 JSON 表
tests/
  unit/                 Vitest 单元测试
  visual/               参考帧基准图与着色器源码哈希
  e2e/                  交互测试基准截图与 DOM 状态
  perf/                 帧率基准结果
tools/                  回归检查脚本（截图、比对、着色器、交互、覆盖率、verify）
```

## 约定

- **世界构建顺序**：`src/entry.js` 先加载地形，再按阵营加载 `world/allies.js` 或 `world/soviet/index.js`。`src/world/index.js` 按固定顺序导入各模块。后面的模块可能会修改前面模块放进 `base` 的物体，所以调整顺序前先跑 `npm run verify`。
- **随机数**：没有全局随机流。用到随机数的模块都通过 `createRandom(种子)` 创建自己的生成器，所以模块执行顺序不会影响随机结果。
- **着色器**：每个着色器阶段是 `src/render/shaders/*.glsl` 里的一个文件，公共片段用 `#include <tidal/名字>` 引入，在 `compose.js` 的 `chunks` 里登记。
- **标定数据**：`src/data/*.json` 是对照参考图拟合出来的参数，形状由 `tests/unit/data.test.js` 校验。
- **URL 参数**：`?paused` 启动时冻结时间（交互测试使用）；`?quality` 原画质；`?fps-check` 帧率基准；`?sunStudy` / `?coatingStudy` / `?meshStudy` 是标定工具。

## 回归检查是怎么工作的

`npm run verify` 会构建生产版本、在临时端口启动预览服务，然后依次运行：

1. `tools/visual/capture.mjs` 通过游戏里的 `window.__tidalCaptureReferenceFrame` 钩子，在固定机位、时间为 0 的条件下渲染 5 张参考帧（4 个角度 + 物体 id 通道），和 `tests/visual/baseline/` 逐像素比对，要求 0 差异。
2. `tools/visual/shaders.mjs` 拦截交给 WebGL 的全部着色器源码，和 `tests/visual/shaders.baseline.json` 的哈希比对。
3. `tools/e2e/interaction.mjs` 在 `?paused` 下模拟拖动旋转、滚轮缩放、平移、快捷键、框选和下令，逐步截图，再和 `tests/e2e/baseline/` 比对，同时核对 DOM 状态。
4. `tools/e2e/factions.mjs` 从盟军切换至苏军，检查车辆移动和原画质，再切回盟军。

如果是**有意**改动画面，确认新画面正确后，重新生成基准：`npm run preview` 起服务后执行 `npm run visual:baseline`，着色器基准用 `node tools/visual/shaders.mjs --mode record`，交互基准用 `node tools/e2e/interaction.mjs --out tests/e2e/baseline`。
