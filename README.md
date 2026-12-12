# Quantum Atlas · 交互式量子力学实验室

**Windows 11 快速启动**　解压后双击 [QuantumAtlas.html](QuantumAtlas.html)，或运行 [start.cmd](start.cmd)。推荐最新版 Chrome 或 Edge。单个 HTML 内已有计算引擎、界面、排版字体、教材和源码，无需安装 Node.js、Python、显卡驱动扩展或联网。首次进入氢原子 3d 轨道。浏览器如果只显示文件内容，请用“打开方式”选择 Chrome 或 Edge。

![Quantum Atlas 氢原子电子云](screenshots/lab-5.png)

## 从这里开始

1. 拖动氢原子改变视角，滚轮缩放。切换等值面和截面。把主量子数调成 1，程序会约束另外两个量子数。
2. 选择量子隧穿，点击复位，再播放到末尾。比较右侧概率、单能透射和动量谱平均。把 V₀ 改成零即可观察自由波包。
3. 在量子势阱中选手绘势场，按住鼠标在下方金色图上画出两个谷底。切到能级图观察能隙。调整混合比例和初相位。
4. 在双缝中切到远场计数，将计数设为每帧 1 次，复位后单步观察单次事件。再用每帧 32 次积累条纹。将路径标记调到 1，比较单缝包络。
5. 在量子电路中选 Grover，复位后逐列执行，再选择 QFT 并将输入设为 1。点击保存可得到完整的电路及当前实验参数。

## 操作与文件

- 左侧选择实验。窄屏通过左上角打开目录。主视图右上角可放大，Esc 退出。空格播放或暂停，方向键单步，输入框聚焦时使用控件本身的键盘操作。
- 播放条表示当前实验的物理时间、观察角度、事件数或电路列。复位回到起点，保留参数。恢复默认重建实验，切换实验也会重建，切换前可先保存。
- 保存和加载通过本地 JSON 文件完成，包含参数、进度、随机种子、视角、手绘点及当前电路。离散随机实验采用可重放的伪随机序列。保存不上传数据。
- 导出 CSV 提供当前实验的数值，PNG 提供主画面及测量值，或单独重绘右侧图表。主画面截图不包括编辑器控件。氢原子 CSV 是归一化径向分布，二维 CSV 为整张网格。各实验的完整浏览器截图见 [screenshots](screenshots)。
- 主视图下方有直观观察、公式与推导、算法与源码三层。公式下的数值输入和右侧滑块双向同步。公式结构固定，可编辑的是参数。初始选择以图形清晰为主，部分实验打开时位于中间帧。
- 原子单位下 ħ、电子质量和玻尔半径均取 1。点击使用指南查看换算。[数学理论与数值误差](docs/THEORY.md) 给出逐实验的模型、边界、适用条件和原理。

## 实验与范围

| 编号 | 实验图 | 计算范围 |
|---|---|---|
| 01 | [双缝](screenshots/lab-1.png) | 128² / 256² 网格、FFT 分裂、单列吸收损失，另有独立的远场路径标记模型 |
| 02 | [隧穿](screenshots/lab-2.png) | 有限差分与 Crank–Nicolson、概率流、波包和定态比较 |
| 03 | [势阱](screenshots/lab-3.png) | 四种势场，前八级，前六态之一与相邻态叠加，最多 512 个内部节点 |
| 04 | [谐振子](screenshots/lab-4.png) | n=0…8，谐振子本征态、相干态与经典轨道 |
| 05 | [氢原子](screenshots/lab-5.png) | n=1…6，复球谐、14.5 万点、[等值面](screenshots/isosurface.png)、[截面](screenshots/section.png) |
| 06 | [不确定性](screenshots/lab-6.png) | 1024 点 FFT，高斯、双峰、奇宇称包络和自由演化 |
| 07 | [自旋](screenshots/lab-7.png) | 三维进动、Stern–Gerlach 投影统计。束迹示意，未求解粒子空间轨道 |
| 08 | [Bloch 球](screenshots/lab-8.png) | 任意纯态、常见单门与自选旋转轴 |
| 09 | [纠缠](screenshots/lab-9.png) | 四个 Bell 态、xz 平面测量基、CHSH 与一种局域模型 |
| 10 | [退相干](screenshots/lab-10.png) | 单比特 Markov 振幅阻尼、相位阻尼、Lindblad RK4 |
| 11 | [电路](screenshots/lab-11.png) | 三比特、16 列、每列一个门。DJ、两位 Grover 和三位 QFT，末端采样 |

这是有限网格教学模拟器。阈值面和点云是数值近似。等值面在高 n 时可能漏掉很小的内层。高分辨率双缝重算和提取等值面可能需要短暂等待。网格细化、改变步长以及边界距离检查应先于定量解读。

## 浏览器服务与开发

本机 HTTP 可选。安装 Node.js 24 后，在项目目录运行 `node serve.mjs`，访问 [http://127.0.0.1:4173/](http://127.0.0.1:4173/)，按 Ctrl+C 停止。服务仅监听回环地址。若端口已占用，可先在 PowerShell 运行 `$env:PORT=4180` 并相应修改网址。也可以直接用浏览器打开单文件。地址末尾加 #1 至 #11 可指定启动实验。

开发版本在 Windows PowerShell 执行以下命令。依赖仅在安装或更新时需要网络。端到端测试使用已安装的桌面 Chrome。

```powershell
npm.cmd ci
npm.cmd run verify
py -3.12 -m pip install "numpy>=2" "scipy>=1.15"
py -3.12 tests/reference.py
```

- `npm.cmd run check` 严格类型检查。`npm.cmd run build` 重新生成 HTML 与数学教材。改动源代码后先构建，再刷新网页。
- `npm.cmd test` 数值验证并输出 [测试表](docs/TESTS.md) 和 test-out/oracle.json。随后运行 Python 参考程序生成 [独立复核](docs/SCIPY.md)。Python 为可选验证工具。
- `npm.cmd run ui` 运行 Chrome 视图和操作测试，更新截图及 [浏览器报告](docs/BROWSER.md)。`verify` 依次执行类型检查、构建、数值和浏览器测试。
- src/engine.ts 包含波函数基础算子，quantum.ts 处理复线性代数。lab.ts 定义实验和渲染接口。新增实验时实现 Lab，在 labs.ts 注册，加入图标与 theory.ts 的推导，并添加解析或独立数值基准。Canvas 2D 与 CPU 投影无需 WebGL。二维传播使用内嵌 Worker，创建失败时回到主线程计算。

[研究和许可](docs/REFERENCES.md) · [阶段记录与恢复](docs/PROGRESS.md)

