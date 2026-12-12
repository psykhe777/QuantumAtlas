# SciPy 独立复核

Python 3.12.10 · NumPy 2.5.4 · SciPy 1.18.1

|比较|最大绝对误差|容限|结果|
|---|---:|---:|---|
|Sturm vs SciPy tridiagonal|6.4393e-14|1e-10|PASS|
|CN vs spectral density at t=14|8.4689e-06|0.0005|PASS|
|Hydrogen complex wavefunction|2.1051e-18|1e-14|PASS|
|Lindblad vs DOP853|4.405e-09|5e-08|PASS|

隧穿在相同空间网格上用全谱分解消除时间步误差。氢原子对比 60 点复振幅。开放系统独立使用自适应八阶积分。
