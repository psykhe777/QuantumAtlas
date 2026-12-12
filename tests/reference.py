"""Independent references for the values emitted by npm test."""
from pathlib import Path
import json, sys
import numpy as np
import scipy
from scipy.linalg import eigh_tridiagonal
from scipy.special import eval_genlaguerre, sph_harm_y
from scipy.integrate import solve_ivp
from math import factorial
root = Path(__file__).resolve().parents[1]
actual = json.loads((root/'test-out/oracle.json').read_text())
results = []
def verify(title, a, b, limit):
    err = np.max(np.abs(np.asarray(a)-np.asarray(b)))
    print(title, err)
    results.append((title, f'{err:.5g}', limit, 'PASS' if err <= limit else 'FAIL'))

i = np.arange(256)
diagonal = 400 + .8*np.sin(i*.037) + np.cos(i*.061)**2
values = eigh_tridiagonal(diagonal, np.full(255,-200.), eigvals_only=True, select='i', select_range=(0,7))
verify('Sturm vs SciPy tridiagonal', actual['eig'], values, 1e-10)
# Propagate exactly on the same spatial mesh, eliminating time discretization.
dx = 80/2048
x = (np.arange(2048) - 1023.5)*dx
V = np.clip((.5-np.abs(x))/dx+.5, 0, 1)*2.5
e, u = eigh_tridiagonal(1/dx**2+V,np.full(2047,-.5/dx**2))
psi = np.exp(-(x+13)**2/16+2j*(x+13))
psi /= np.linalg.norm(psi)
exact = u @ (np.exp(-14j*e)*(u.T @ psi))
verify('CN vs spectral density at t=14', actual['tunnel'], abs(exact)**2/dx, 5e-4)

n,l,m = 5,3,-2
x = np.arange(60)/3-10
r = np.sqrt(x*x+13)
rho = 2*r/n
R = np.sqrt((2/n)**3*factorial(n-l-1)/(2*n*factorial(n+l)))*np.exp(-rho/2)*rho**l*eval_genlaguerre(n-l-1,2*l+1,rho)
psi = R*sph_harm_y(l,m,np.arccos(2/r),np.arctan2(3,x))
d,a = np.array(actual['wave']).T
verify('Hydrogen complex wavefunction',np.sqrt(d)*np.exp(1j*a),psi,1e-14)

v = np.array([np.cos(.9), np.sin(.9)*np.exp(.3j)])
H = np.diag([-1.,1.])
As = [np.sqrt(.27)*np.array([[0,1],[0,0]]),np.sqrt(.08)*H]
def derivative(t,y):
    p = y.reshape(2,2)
    result = -1j*(H@p-p@H)
    for L in As:
        B = L.T @ L
        result += L@p@L.T-(B@p+p@B)/2
    return result.ravel()
sol = solve_ivp(derivative,(0,9),np.outer(v,v.conj()).ravel(),rtol=1e-12,atol=1e-14,method='DOP853')
verify('Lindblad vs DOP853',np.array(actual['rho'])@[1,1j],sol.y[:,-1].reshape(2,2),5e-8)
(root/'docs/SCIPY.md').write_text(f'# SciPy 独立复核\n\nPython {sys.version.split()[0]} · NumPy {np.__version__} · SciPy {scipy.__version__}\n\n|比较|最大绝对误差|容限|结果|\n|---|---:|---:|---|\n'+'\n'.join('|'+'|'.join(map(str,r))+'|' for r in results)+'\n\n隧穿在相同空间网格上用全谱分解消除时间步误差。氢原子对比 60 点复振幅。开放系统独立使用自适应八阶积分。\n',encoding='utf8')
assert all(r[3]=='PASS' for r in results)

