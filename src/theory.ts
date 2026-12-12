// Shared by the embedded lessons and the exported theory reference.
const tex = String.raw
export const core: Record<number, [string, string, string][]> = {
  1: [
    [
      '二维含时方程',
      tex`i\partial_t\psi=\big[-(\partial_x^2+\partial_y^2)/(2m)+V\big]\psi`,
      '波长规定中心波矢 k=2π/λ，群速度为 k/m。自由动量分量积累 −|k|²Δt/(2m) 的相位。质量增大时到达同一位置需要更长的时间。',
    ],
    [
      'Strang 分裂',
      tex`U(\Delta t)\simeq e^{-i V\Delta t/2}\mathcal F^{-1}e^{-i |k|^2\Delta t/(2m)}\mathcal F e^{-i V\Delta t/2}`,
      '每一步先乘半步势能相位。沿各行、列做 FFT，在动量表象乘动能相位。逆变换后再走半步势能。无限精度下这些操作都保持范数。',
    ],
    [
      '边缘损失',
      tex`\Delta P_{\rm abs}=\sum_j(1-M_j^2)|\psi_j|^2\Delta x\Delta y`,
      '0≤M≤1 是边缘衰减掩膜。累计损失由乘掩膜前的波函数计算。改变吸收层参数和盒宽可以检查伪反射。远场计数单独归一化。',
    ],
  ],
  2: [
    [
      '初态与连续性',
      tex`\psi_0\propto e^{-(x-x_0)^2/(4\sigma^2)+ip_0x},\quad \partial_t|\psi|^2+\partial_xj=0`,
      '用薛定谔方程乘 ψ*，再减其复共轭，实势能项抵消。网格右侧界面流为 Im(ψⱼ*ψⱼ₊₁)/(mΔx)。末点右侧为封闭边界。',
    ],
    [
      'Cayley 变换',
      tex`U_{\rm CN}=(I+iH\Delta t/2)^{-1}(I-iH\Delta t/2)`,
      '在时间中点用前后两帧的平均值近似波函数，移项后解三对角方程。静态厄米 H 使分子、分母互为伴随且可交换，因而 U 酉并与 H 对易。守恒并不保证相位精确。',
    ],
    [
      '透射谱',
      tex`T_{\rm packet}\simeq\frac{\int_0^\infty T(p^2/2m)e^{-2\sigma^2(p-p_0)^2}\,dp}{\int_0^\infty e^{-2\sigma^2(p-p_0)^2}\,dp}`,
      '自由传播距离足够且波包未碰到边界时才比较。谱平均使用中心两侧各 5 个动量标准差。能量恰到势垒顶时 T=1/(1+mV₀a²/2)。',
    ],
  ],
  3: [
    [
      '空间离散',
      tex`H_{jj}=1/(m\Delta x^2)+V_j,\quad H_{j,j\pm1}=-1/(2m\Delta x^2)`,
      '固定端点 ψ=0。将左右相邻点的 Taylor 展开相加，奇次项抵消，得到三点中心差分。Hermitian 对称性保证能量实且不同本征值的向量正交。',
    ],
    [
      '本征值计数',
      tex`d_j=H_{jj}-E-|H_{j,j-1}|^2/d_{j-1}`,
      '首项没有分式。负主元的数目给出低于试探能量的本征值个数。二分后对 H−E 加微小移位，用逆迭代与正交化得到各态。',
    ],
    [
      '硬墙基准',
      tex`u_n=\sqrt{2/L}\sin[n\pi(x+L/2)/L],\quad E_n=n^2\pi^2/(2mL^2)`,
      '盒长 L=12。无限深井中本征向量在两端为零，正弦项的半波数必须是正整数。可用 n=1 的能量比较各网格。',
    ],
  ],
  4: [
    [
      '升降算符',
      tex`a=\frac{\omega x+ip}{\sqrt{2\omega}},\qquad H=\omega(a^\dagger a+1/2)`,
      '用 [x,p]=i 得 [a,a†]=1。a†a 非负，基态满足 aψ=0。解一阶微分方程得到高斯函数。',
    ],
    [
      '相干态中心',
      tex`\langle x\rangle=A\cos\omega t,\quad\langle p\rangle=-A\omega\sin\omega t,\quad\Delta x^2=1/(2\omega)`,
      '位移不会改变真空涨落。相干态能量等于经典轨道能量加零点能，能量期望本身可以落在两条本征能级之间。',
    ],
  ],
  5: [
    [
      '径向函数',
      tex`R_{n\ell}=\sqrt{(2/n)^3\frac{(n-\ell-1)!}{2n(n+\ell)!}}e^{-s/2}s^\ell L_{n-\ell-1}^{2\ell+1}(s),\quad s=2r/n`,
      '非负 r 的归一化测度为 r²dr。径向正节点数 n−ℓ−1。右侧图为 r²|R|²，不等于穿过原点的空间密度切片。',
    ],
    [
      '复球谐',
      tex`Y_\ell^m=\sqrt{\frac{2\ell+1}{4\pi}\frac{(\ell-m)!}{(\ell+m)!}}P_\ell^m(\cos\theta)e^{im\phi}\quad(m\ge0)`,
      '采用 Condon–Shortley 符号约定。负 m 用 (−1)ᵐ 乘以正 m 函数的共轭。相位取 t=0，节点处相位没有定义。',
    ],
  ],
  6: [
    [
      '离散傅里叶变换',
      tex`\tilde v_k=\frac1{\sqrt N}\sum_{j=0}^{N-1}v_j e^{-2\pi ijk/N},\quad\Delta p=2\pi/(N\Delta x)`,
      'vⱼ=ψ(xⱼ)√Δx。基 2 FFT 将奇偶索引分开递归合并，运算量 O(N log N)。频率重排到零动量居中，坐标起点的平移仅引入相位。',
    ],
    [
      '测量矩',
      tex`\mu=\sum_j x_j|v_j|^2,\qquad\Delta x^2=\sum_j(x_j-\mu)^2|v_j|^2`,
      '在动量表象对 p 同样求矩。在有限周期网格上连续对易关系只对远离边界、混叠很小的态近似成立。',
    ],
  ],
  7: [
    [
      'Pauli 算符',
      tex`\sigma_{\bf n}=\begin{pmatrix}n_z&n_x-i n_y\\ n_x+i n_y&-n_z\end{pmatrix},\quad S_{\bf n}=\sigma_{\bf n}/2`,
      '设置单位向量 n 的极角和方位角。取 n 为 x、y、z 即可检查三个 Pauli 矩阵。磁场轴与分析器轴独立。',
    ],
    [
      '理想测量',
      tex`P_+=\tfrac12(1+\mathbf r\cdot\mathbf n),\quad \rho_+=\Pi_+\rho\Pi_+/P_+`,
      '条件态仅在 P₊>0 时定义。测量一批重新制备的体系与对同一粒子连续投影是两种不同实验。',
    ],
  ],
  8: [
    [
      '复向量与内积',
      tex`\langle u|v\rangle=\sum_j u_j^*v_j,\quad U^\dagger U=I`,
      '复数乘法对应幅值相乘和相位相加。矩阵作用是各行与列向量相乘求和。取内积时左侧必须共轭。酉门保持所有内积。',
    ],
    [
      '球面坐标',
      tex`\mathbf r=(2\Re\alpha^*\beta,2\Im\alpha^*\beta,|\alpha|^2-|\beta|^2)`,
      '纯态长度为 1。S 和 T 门的对角相位分别为 π/2 与 π/4。|0⟩ 和 |1⟩ 的测量概率等于振幅模方。',
    ],
  ],
  9: [
    [
      '张量积',
      tex`(A\otimes B)_{ik,jl}=A_{ij}B_{kl},\quad |\Phi^+\rangle=(|00\rangle+|11\rangle)/\sqrt2`,
      '两个二能级系统的联合空间有四个基底。对另一个子系统的同一指标求和得到偏迹，任一 Bell 态的偏迹均为 I/2。',
    ],
    [
      '联合投影',
      tex`P(s,t)=\operatorname{Tr}\big[\rho(\Pi_s^{a}\otimes\Pi_t^{b})\big]`,
      '先计算同一对上的联合概率，再将结果乘积平均。对 Φ⁺ 和 xz 测量面，E=cos(a−b)，采用默认角度得到 S=2√2。',
    ],
  ],
  10: [
    [
      '密度矩阵',
      tex`\rho=\sum_k p_k|\psi_k\rangle\langle\psi_k|=\tfrac12(I+\mathbf r\cdot\boldsymbol\sigma)`,
      '概率非负且和为 1。对任意向量，ρ 的二次型是模方的非负加权和。二阶厄米矩阵的迹与行列式给出两个特征值。',
    ],
    [
      '纯度和熵',
      tex`\mathcal P=\operatorname{Tr}\rho^2=\tfrac12(1+|\mathbf r|^2),\qquad S=-\sum_j\lambda_j\log_2\lambda_j`,
      '约定 0 log 0=0。纯态的熵为零，单比特完全混合态的熵为一比特。振幅阻尼和纯退相干对布居的影响不同。',
    ],
  ],
  11: [
    [
      '偏迹与纠缠',
      tex`(\rho_q)_{ab}=\sum_s\psi_{as}\psi_{bs}^*`,
      's 枚举另外两位。约化态本征值相等时该比特与其余系统最大纠缠。单比特熵不能区分所有多体纠缠类型。',
    ],
    [
      'Grover 扩散',
      tex`D=2|s\rangle\langle s|-I,\quad |s\rangle=\tfrac12\sum_{j=0}^3|j\rangle`,
      '先用 CZ 翻转目标项 11，再用 H、X、CZ、X、H 实现相差全局负号的扩散。四项搜索只需一轮。第三个比特旁观。',
    ],
    [
      '离散量子傅里叶变换',
      tex`F_{jk}=2^{-3/2}e^{2\pi i jk/8}`,
      '二进制展开相位可分成 Hadamard 与受控相位。最后交换高低位。与动量 FFT 的指数符号相反。',
    ],
  ],
}
