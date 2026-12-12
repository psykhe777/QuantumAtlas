# 参考项目与许可记录

2026-12-12 核验。参考仓库在独立临时目录阅读，交付包没有包含其代码、模型文件、图标、插图或界面。以下记录可用对应提交定位，算法均按公开数学定义在 TypeScript 中独立实现。

| 项目及提交 | 许可 | 具体阅读与取舍 |
|---|---|---|
| [shianjeng/quantum-wave-lab](https://github.com/shianjeng/quantum-wave-lab/tree/f55fd5492efd17682f6e7fa152a730fb0834c1a3) | MIT | qwave/solver.py 使用 FFT Strang 分裂，eigen.py 以虚时传播和投影求定态，网页支持绘制势能。Atlas 的二维传播使用分裂方法，一维定态用 Sturm 计数和反迭代，手绘数据保留在存档中。 |
| [qutip/qutip-virtual-lab](https://github.com/qutip/qutip-virtual-lab/tree/d70471879f15f0372e4c9976dbfb3b1de5756a87) | BSD-3-Clause | src/Laboratory 将量子比特、相互作用和浴作为可编辑对象。simulationUtils.tsx 组织 Pauli 算符、初态、坍缩算符和 mesolve 调用。Atlas 直接用复矩阵和 RK4 积分，独立进程仅用于验证。 |
| [hell-codes/quantumviz](https://github.com/hell-codes/quantumviz/tree/c28f5f152e0f34455623f07e40a156f075e718a8) | MIT | js/oscillator.js 用多个 Canvas 联动读数、能量、波与密度，其中波形是正弦乘高斯的示意。Atlas 使用 Hermite 递推与精确相干态相位。 |
| [thinkiamparanoid2/quantum-physics-lab](https://github.com/thinkiamparanoid2/quantum-physics-lab/tree/33a6535e694d11ae0f9f115b62670ab37c140b95) | MIT | web/tunnelling/app.js 组织课程、传播器和完整散射曲线，关注网格覆盖与包宽。Atlas 以 CN 推进，按覆盖比例离散矩形势垒，显示单能和正动量谱平均值。 |
| [HmbleCreator/QuantumWaveFunctionSimulator](https://github.com/HmbleCreator/QuantumWaveFunctionSimulator) | 未确认 | Git 克隆返回 Repository not found，GitHub 公开仓库接口返回 HTTP 404。未能核查源码或许可证，未采用其内容。 |
| [CD-LC/quantum-lab](https://github.com/CD-LC/quantum-lab/tree/5d017c41fdfff0838b14ab2757cfc92d2962c534) | MIT | apps/web/lib/quantum/hydrogen.ts 将 Laguerre、实球谐与径向抽样分离。Atlas 使用复球谐，半径和极角余弦各自逆采样，按复振幅相位着色，密度网格由四面体提面。 |

## 随附的第三方组件

KaTeX 0.19.1 及其配套字体用于数学排版，许可原文见 [KATEX-LICENSE.txt](KATEX-LICENSE.txt)，亦嵌入离线 HTML。依赖和完整性散列由 package-lock.json 固定。构建与验证使用 esbuild、TypeScript、Prettier、Playwright、NumPy 和 SciPy，交付包不含这些工具的安装目录。没有使用付费接口或远程推理服务。

## 数学参考

- D. J. Griffiths 与 D. F. Schroeter，Introduction to Quantum Mechanics，第 3 版。势阱、散射、角动量及氢原子。
- M. A. Nielsen 与 I. L. Chuang，Quantum Computation and Quantum Information。量子门、密度矩阵、测量及量子算法。
- [NIST DLMF 第 14 章](https://dlmf.nist.gov/14) 与 [第 18 章](https://dlmf.nist.gov/18)。缔合 Legendre 函数、球谐与正交多项式约定。
- [SciPy eigh_tridiagonal](https://docs.scipy.org/doc/scipy/reference/generated/scipy.linalg.eigh_tridiagonal.html) 与 [solve_ivp](https://docs.scipy.org/doc/scipy/reference/generated/scipy.integrate.solve_ivp.html)。独立参考计算。

