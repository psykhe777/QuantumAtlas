# Quantum Atlas · 数学与计算方法

采用原子单位 ħ=mₑ=e=a₀=1，长度 a₀≈0.0529177 nm，时间 t₀≈24.18884 as，能量 Eₕ≈27.211386 eV。角度滑块用度，内部三角函数用弧度。二维与一维网格的离散态分别乘以 Δx 与 √Δx，单位一致时欧氏范数的平方就是总概率。自旋和电路的基底按计算基顺序排列。

每节与内置教材共享内容。图中的青色与橙色在相位图分别表示相位 0 与 π，其他图按各自图例。时间轴在不同实验中表示演化时间、样本数、视角或电路位置。

## 01　双缝干涉 · Double Slit

在二维传播中看两束衍射波相遇，再切到远场计数并复位播放。调整路径标记强度，观察哪些条纹消失。两种视图使用不同模型。

$$
I(\theta)\propto\operatorname{sinc}^2(\pi a u)[1+(1-D)\cos(2\pi d u)],\quad u=\sin\theta/\lambda
$$

每条均匀缝的远场振幅是孔径的傅里叶变换。两条路径的相位差为 2πdu。对路径标签取迹，交叉项乘标签态的实重叠 1−D。按 dθ/dy 投影到屏幕后归一化抽样。远场条件 L 远大于 (d+a)²/λ，否则只作示意预测。

### 二维含时方程

$$
i\partial_t\psi=\big[-(\partial_x^2+\partial_y^2)/(2m)+V\big]\psi
$$

波长规定中心波矢 k=2π/λ，群速度为 k/m。自由动量分量积累 −|k|²Δt/(2m) 的相位。质量增大时到达同一位置需要更长的时间。

### Strang 分裂

$$
U(\Delta t)\simeq e^{-i V\Delta t/2}\mathcal F^{-1}e^{-i |k|^2\Delta t/(2m)}\mathcal F e^{-i V\Delta t/2}
$$

每一步先乘半步势能相位。沿各行、列做 FFT，在动量表象乘动能相位。逆变换后再走半步势能。无限精度下这些操作都保持范数。

### 边缘损失

$$
\Delta P_{\rm abs}=\sum_j(1-M_j^2)|\psi_j|^2\Delta x\Delta y
$$

0≤M≤1 是边缘衰减掩膜。累计损失由乘掩膜前的波函数计算。改变吸收层参数和盒宽可以检查伪反射。远场计数单独归一化。

### 数值实现与误差

二维独立求解：周期 FFT，半势能、全动能、半势能 Strang 分裂，时间二阶。盒宽 40，墙中心 −4、宽 0.76、高 24/m，固定 λ，质量变化按比例缩放物理时间，等帧表示相同的自由传播距离。源中心 −11，x 标准差 2。外围 4 单位加指数吸收并逐格累计损失。粗网格会改变有效缝宽，吸收不完全可回绕。屏上密度不等于累积到达概率。远场可设每帧 1、8 或 32 次独立抽样。

[slits.ts](../src/slits.ts) · [engine.ts](../src/engine.ts) · [propagate.ts](../src/propagate.ts) · [solver.worker.ts](../src/solver.worker.ts)

## 02　量子隧穿 · Quantum Tunneling

先将时间拖到起点，再按播放。调宽势垒，比较右侧出射波与下方的定态透射曲线。令 V₀ = 0 可观察自由波包展宽。左区在入射阶段包含尚未到达的波。

$$
T^{-1}=1+\frac{V_0^2\sinh^2(a\sqrt{2m(V_0-E)})}{4E(V_0-E)}\quad(E<V_0)
$$

在三个区域分别写出平面波或指数解，令两界面的 ψ 和导数连续，取透射与入射流之比。高于势垒时将双曲正弦换成正弦并取能差绝对值。高斯包 Δp = 1/(2σ)，应对 T 按正动量概率加权。j = Im(ψ*∂ₓψ)/m。

### 初态与连续性

$$
\psi_0\propto e^{-(x-x_0)^2/(4\sigma^2)+ip_0x},\quad \partial_t|\psi|^2+\partial_xj=0
$$

用薛定谔方程乘 ψ*，再减其复共轭，实势能项抵消。网格右侧界面流为 Im(ψⱼ*ψⱼ₊₁)/(mΔx)。末点右侧为封闭边界。

### Cayley 变换

$$
U_{\rm CN}=(I+iH\Delta t/2)^{-1}(I-iH\Delta t/2)
$$

在时间中点用前后两帧的平均值近似波函数，移项后解三对角方程。静态厄米 H 使分子、分母互为伴随且可交换，因而 U 酉并与 H 对易。守恒并不保证相位精确。

### 透射谱

$$
T_{\rm packet}\simeq\frac{\int_0^\infty T(p^2/2m)e^{-2\sigma^2(p-p_0)^2}\,dp}{\int_0^\infty e^{-2\sigma^2(p-p_0)^2}\,dp}
$$

自由传播距离足够且波包未碰到边界时才比较。谱平均使用中心两侧各 5 个动量标准差。能量恰到势垒顶时 T=1/(1+mV₀a²/2)。

### 数值实现与误差

二阶中心差分与 Crank–Nicolson。解 (I+iHΔt/2)ψ′=(I−iHΔt/2)ψ。网格中心按势垒覆盖比例加权，流取右侧半格。封闭硬墙在 ±40 附近，波尾反射和离散色散会影响估计。光滑解全局误差 O(Δt²+Δx²)，跳变附近须加密核查。单步为一个显示帧，内部取最近的整数步。

[engine.ts](../src/engine.ts) · [waves.ts](../src/waves.ts)

## 03　量子势阱 · Potential Wells

令 n = 1、占比 = 0 查看基态。加入相邻能级后，密度出现拍频。切换手绘势场，用鼠标改变金色曲线。有限阱中 E ≥ V₀ 的离散态是盒中态。

$$
\psi=\sqrt{1-b}\,u_n e^{-iE_nt}+\sqrt b\,u_{n+1}e^{i\phi-iE_{n+1}t}
$$

中心差分把 −ψ″/2 + Vψ = Eψ 化为实对称三对角特征问题。将正交本征态展开式代入含时方程，得到各自的相位因子。概率的交叉项按能隙振荡。

### 空间离散

$$
H_{jj}=1/(m\Delta x^2)+V_j,\quad H_{j,j\pm1}=-1/(2m\Delta x^2)
$$

固定端点 ψ=0。将左右相邻点的 Taylor 展开相加，奇次项抵消，得到三点中心差分。Hermitian 对称性保证能量实且不同本征值的向量正交。

### 本征值计数

$$
d_j=H_{jj}-E-|H_{j,j-1}|^2/d_{j-1}
$$

首项没有分式。负主元的数目给出低于试探能量的本征值个数。二分后对 H−E 加微小移位，用逆迭代与正交化得到各态。

### 硬墙基准

$$
u_n=\sqrt{2/L}\sin[n\pi(x+L/2)/L],\quad E_n=n^2\pi^2/(2mL^2)
$$

盒长 L=12。无限深井中本征向量在两端为零，正弦项的半波数必须是正整数。可用 n=1 的能量比较各网格。

### 数值实现与误差

固定区间 [−6,6]，两端 ψ=0。Sturm 序列二分定位前八个本征值，移位反迭代与正交化求本征向量。光滑势二阶收敛，陡峭势和近简并能级需检查网格与边界。手绘为 256 点最近邻重采样。

[engine.ts](../src/engine.ts) · [waves.ts](../src/waves.ts)

## 04　量子谐振子 · Harmonic Oscillator

切换本征态并令 n = 0。即使能量最低，分布也有宽度。切回相干态，概率峰来回移动而宽度保持不变。

$$
E_n=(n+\tfrac12)\omega,\quad u_n\propto e^{-\xi^2/2}H_n(\xi),\quad \xi=\sqrt\omega x
$$

提取高斯因子后得到 H″−2ξH′+2nH=0。级数必须截断才能归一化，故 n 为非负整数。将基态位移并赋予线性相位得到相干态，其均值按经典运动，方差为 1/(2ω)。

### 升降算符

$$
a=\frac{\omega x+ip}{\sqrt{2\omega}},\qquad H=\omega(a^\dagger a+1/2)
$$

用 [x,p]=i 得 [a,a†]=1。a†a 非负，基态满足 aψ=0。解一阶微分方程得到高斯函数。

### 相干态中心

$$
\langle x\rangle=A\cos\omega t,\quad\langle p\rangle=-A\omega\sin\omega t,\quad\Delta x^2=1/(2\omega)
$$

位移不会改变真空涨落。相干态能量等于经典轨道能量加零点能，能量期望本身可以落在两条本征能级之间。

### 数值实现与误差

m=1。H₀=1，H₁=2ξ，递推 Hₙ₊₁=2ξHₙ−2nHₙ₋₁。解析时间相位，区间 ±12、间距 0.04 数值归一化。高阶多项式会放大尾部舍入误差。

[gauss.ts](../src/gauss.ts)

## 05　氢原子电子云 · Hydrogen Orbitals

观察 3d 轨道的两瓣和环。颜色表示波函数相位，点的分布来自位置概率。调整 n、ℓ、m，再切换截面寻找节点。播放仅旋转观察视角，定态密度不随时间变化。截切拉到最右时显示完整云或中央截面。

$$
\psi_{n\ell m}=R_{n\ell}(r)Y_\ell^m(\theta,\phi),\qquad E_n=-\frac{1}{2n^2}
$$

将库仑势 −1/r 的定态方程分离变量。角向正则性给出缔合 Legendre 函数与 exp(imφ)，径向多项式截断得到 r^ℓ exp(−r/n)L⁽²ℓ⁺¹⁾ₙ₋ℓ₋₁(2r/n)。由体积元 r² dr d(cos θ) dφ 得到径向边缘概率。使用复球谐，±m 密度相同，相位绕向相反。

### 径向函数

$$
R_{n\ell}=\sqrt{(2/n)^3\frac{(n-\ell-1)!}{2n(n+\ell)!}}e^{-s/2}s^\ell L_{n-\ell-1}^{2\ell+1}(s),\quad s=2r/n
$$

非负 r 的归一化测度为 r²dr。径向正节点数 n−ℓ−1。右侧图为 r²|R|²，不等于穿过原点的空间密度切片。

### 复球谐

$$
Y_\ell^m=\sqrt{\frac{2\ell+1}{4\pi}\frac{(\ell-m)!}{(\ell+m)!}}P_\ell^m(\cos\theta)e^{im\phi}\quad(m\ge0)
$$

采用 Condon–Shortley 符号约定。负 m 用 (−1)ᵐ 乘以正 m 函数的共轭。相位取 t=0，节点处相位没有定义。

### 数值实现与误差

无限重核、忽略自旋。两张 4096 格累积分布表逆采样半径和 cos θ，方位角均匀。截断尾部使采样有微小偏差。等值面以 57³ 格点、四面体线性插值提取相对峰值的密度面，深度排序近似遮挡。高 n 的内层可能欠采样。截面亮度采用幂律。

[atom.ts](../src/atom.ts) · [cloud.ts](../src/cloud.ts) · [space.ts](../src/space.ts)

## 06　不确定性原理 · Position & Momentum

在 t = 0、β = 0 时改变高斯宽度，乘积保持在 1/2。给波包加二次相位，或切换到奇宇称态，再观察两幅图。

$$
\Delta x\Delta p\ge\tfrac12|\langle[x,p]\rangle|=\tfrac12
$$

对 (x−⟨x⟩)ψ 与 (p−⟨p⟩)ψ 使用柯西不等式，取内积虚部得到对易子。无啁啾的最小高斯满足两向量相差纯虚倍数。加入 βx² 后初始动量方差为 1/(4σ²)+4β²σ²。

### 离散傅里叶变换

$$
\tilde v_k=\frac1{\sqrt N}\sum_{j=0}^{N-1}v_j e^{-2\pi ijk/N},\quad\Delta p=2\pi/(N\Delta x)
$$

vⱼ=ψ(xⱼ)√Δx。基 2 FFT 将奇偶索引分开递归合并，运算量 O(N log N)。频率重排到零动量居中，坐标起点的平移仅引入相位。

### 测量矩

$$
\mu=\sum_j x_j|v_j|^2,\qquad\Delta x^2=\sum_j(x_j-\mu)^2|v_j|^2
$$

在动量表象对 p 同样求矩。在有限周期网格上连续对易关系只对远离边界、混叠很小的态近似成立。

### 数值实现与误差

周期区间 [−32,32)，N=1024，FFT 取居中频率，动量系数除以 √N。自由粒子乘 exp(−ip²t/2) 后逆变换。图中仅展示中心区，矩用全网格计算，接近边界时周期回绕会污染普通位置方差。双峰态乘 cos(1.6x)，奇态乘 x（相对载波）。

[gauss.ts](../src/gauss.ts) · [engine.ts](../src/engine.ts)

## 07　量子自旋 · Stern–Gerlach

调节磁场改变进动方向，再改变蓝色的分析器轴。切换分束测量，比较理论概率和两束粒子数。重复测量在当前时刻重新抽样。

$$
P_\pm=\langle\psi|\tfrac12(I\pm\mathbf n\cdot\boldsymbol\sigma)|\psi\rangle
$$

Pauli 算符 σₙ 的本征值为 ±1。投影算符之和为 I，故两路概率互补。先在均匀场中以 H=ωσᴮ/2 进动，再由独立梯度场沿 n 测量。

### Pauli 算符

$$
\sigma_{\bf n}=\begin{pmatrix}n_z&n_x-i n_y\\ n_x+i n_y&-n_z\end{pmatrix},\quad S_{\bf n}=\sigma_{\bf n}/2
$$

设置单位向量 n 的极角和方位角。取 n 为 x、y、z 即可检查三个 Pauli 矩阵。磁场轴与分析器轴独立。

### 理想测量

$$
P_+=\tfrac12(1+\mathbf r\cdot\mathbf n),\quad \rho_+=\Pi_+\rho\Pi_+/P_+
$$

条件态仅在 P₊>0 时定义。测量一批重新制备的体系与对同一粒子连续投影是两种不同实验。

### 数值实现与误差

使用解析 SU(2) 旋转和 Born 规则。随机数种子可重放。轨道分束为示意，屏斑宽度是显示参数，未求解磁场中的空间波包。有限样本频率标准差 √(P(1−P)/600)。

[spin.ts](../src/spin.ts) · [quantum.ts](../src/quantum.ts)

## 08　Bloch 球 · Bloch Sphere

选取 θ=0 得到 |0⟩。选择 H 门生成等幅叠加，改变橙色旋转轴并播放。青色向量是态，拖动图形只改变相机。

$$
R_{\bf n}(\gamma)=I\cos(\gamma/2)-i\,({\bf n}\cdot\boldsymbol\sigma)\sin(\gamma/2)
$$

(n·σ)²=I，故指数的偶次与奇次项分别组成余弦和正弦。将 U 作用于 (cos(θ/2), exp(iφ)sin(θ/2))ᵀ 后左乘 R。全局相位不影响 Bloch 向量或测量。

### 复向量与内积

$$
\langle u|v\rangle=\sum_j u_j^*v_j,\quad U^\dagger U=I
$$

复数乘法对应幅值相乘和相位相加。矩阵作用是各行与列向量相乘求和。取内积时左侧必须共轭。酉门保持所有内积。

### 球面坐标

$$
\mathbf r=(2\Re\alpha^*\beta,2\Im\alpha^*\beta,|\alpha|^2-|\beta|^2)
$$

纯态长度为 1。S 和 T 门的对角相位分别为 π/2 与 π/4。|0⟩ 和 |1⟩ 的测量概率等于振幅模方。

### 数值实现与误差

直接复矩阵乘法，无积分误差。Bloch 分量为 Tr(ρσⱼ)。极点的方位角没有定义。显示数值会舍入。

[quantum.ts](../src/quantum.ts) · [spin.ts](../src/spin.ts)

## 09　纠缠与 Bell 不等式 · CHSH Experiment

默认四个角度使 Φ⁺ 态达到最大 CHSH 违背。改变一个方向，比较青色量子预测与橙色共享随机方向模型。量子纠缠不能用于超光速通信。

$$
S=E_{ab}+E_{ab'}+E_{a'b}-E_{a'b'},\qquad |S|_{\rm local}\le 2
$$

若四个结果均预先取 ±1，则 B+B′ 和 B−B′ 恰有一个为零，所以每次组合的绝对值为 2。量子关联 E=⟨σₐ⊗σᵦ⟩，Bell 态的局域约化态是 I/2，于是 P(s,t)=(1+stE)/4。求和消去任一方输出便得到无信号条件。

### 张量积

$$
(A\otimes B)_{ik,jl}=A_{ij}B_{kl},\quad |\Phi^+\rangle=(|00\rangle+|11\rangle)/\sqrt2
$$

两个二能级系统的联合空间有四个基底。对另一个子系统的同一指标求和得到偏迹，任一 Bell 态的偏迹均为 I/2。

### 联合投影

$$
P(s,t)=\operatorname{Tr}\big[\rho(\Pi_s^{a}\otimes\Pi_t^{b})\big]
$$

先计算同一对上的联合概率，再将结果乘积平均。对 Φ⁺ 和 xz 测量面，E=cos(a−b)，采用默认角度得到 S=2√2。

### 数值实现与误差

各角度在 xz 平面从 z 轴起算。局域例子共享均匀角 λ，各自返回 sign cos(θ−λ)，关联为 1−2δ/π，δ 为最小夹角。通过复矩阵张量积计算量子预测，独立抽取四组样本。有限样本可能超过理论界限。

[open.ts](../src/open.ts) · [quantum.ts](../src/quantum.ts)

## 10　量子退相干 · Open Quantum Systems

单独打开相位阻尼，横向分量衰减而布居不变。加入振幅阻尼后系统趋向 |0⟩，纯度可先降后升。将两个速率都调为零可观察封闭演化。

$$
\dot\rho=-i[H,\rho]+\sum_j(L_j\rho L_j^\dagger-\tfrac12\{L_j^\dagger L_j,\rho\})
$$

H=−ωZ/2，跳跃算符为 √γ |0⟩⟨1| 和 √(κ/2) Z。因此 ρ₁₁ 按 γ 衰减，非对角元按 γ/2+κ 衰减。此处 |0⟩ 是约定的阻尼目标。用 (1±|r|)/2 两个特征值计算以 2 为底的冯诺依曼熵。

### 密度矩阵

$$
\rho=\sum_k p_k|\psi_k\rangle\langle\psi_k|=\tfrac12(I+\mathbf r\cdot\boldsymbol\sigma)
$$

概率非负且和为 1。对任意向量，ρ 的二次型是模方的非负加权和。二阶厄米矩阵的迹与行列式给出两个特征值。

### 纯度和熵

$$
\mathcal P=\operatorname{Tr}\rho^2=\tfrac12(1+|\mathbf r|^2),\qquad S=-\sum_j\lambda_j\log_2\lambda_j
$$

约定 0 log 0=0。纯态的熵为零，单比特完全混合态的熵为一比特。振幅阻尼和纯退相干对布居的影响不同。

### 数值实现与误差

时间无关 Markov 模型。用经典四阶 Runge–Kutta 直接积分复密度矩阵，固定时间全局误差 O(Δt⁴)。有限步长一般不保证完全正，检查迹和最小特征值，未强制归一化。

[open.ts](../src/open.ts) · [quantum.ts](../src/quantum.ts) · [space.ts](../src/space.ts)

## 11　量子电路 · Circuit Workbench

拖入量子门或选中后点击线路。点击已有门删除，拖动可移动。每列一个门，控制位与目标重合时顺延一位，CCX 由其余两位控制。复位后逐列单步。q0 为最高位。颜色编码复振幅相位。

$$
\psi_{j+1}=U_j\psi_j,\quad P(b)=|\psi_b|^2,\quad S_q=-\operatorname{Tr}(\rho_q\log_2\rho_q)
$$

逐门左乘初态，按其余两位求和得到单比特约化态。纯全局态下 S_q 量化该位与其余两位间的纠缠。DJ 用 |−⟩ 的相位回踢编码函数。Grover 先反转目标相位再绕均值反射。QFT 将第 k 个基矢映到 exp(2πijk/8)/√8 的各分量。

### 偏迹与纠缠

$$
(\rho_q)_{ab}=\sum_s\psi_{as}\psi_{bs}^*
$$

s 枚举另外两位。约化态本征值相等时该比特与其余系统最大纠缠。单比特熵不能区分所有多体纠缠类型。

### Grover 扩散

$$
D=2|s\rangle\langle s|-I,\quad |s\rangle=\tfrac12\sum_{j=0}^3|j\rangle
$$

先用 CZ 翻转目标项 11，再用 H、X、CZ、X、H 实现相差全局负号的扩散。四项搜索只需一轮。第三个比特旁观。

### 离散量子傅里叶变换

$$
F_{jk}=2^{-3/2}e^{2\pi i jk/8}
$$

二进制展开相位可分成 Hadamard 与受控相位。最后交换高低位。与动量 FFT 的指数符号相反。

### 数值实现与误差

固定三比特 8 维复向量，16 列。按掩码提取成对振幅，满足控制条件时应用 2×2 矩阵。CS 与 CP 分别施加 π/2 与 π/4 受控相位。每步仅有浮点舍入误差。末端重复按 Born 分布采样，无中途测量。

[circuit.ts](../src/circuit.ts) · [quantum.ts](../src/quantum.ts) · [editor.ts](../src/editor.ts)
