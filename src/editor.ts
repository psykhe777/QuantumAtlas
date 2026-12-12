import { arr, sum, random, atan2, min, max } from './engine'
import { Lab, Params, label, white, aqua, gold, fmt, pct, phase } from './lab'
import { cx } from './spin'
import { sq } from './quantum'
import { Gate, names, circuit, operate, entanglement, binary, basis } from './circuit'
let steps: (Gate | null)[] = [],
  selected = 'H',
  control = 0,
  from = -1,
  refresh = () => {}
const count = 16
export function snapshot() {
  return steps
}
function preset(p: Params) {
  const seq = circuit(p.preset)
  steps = Array.from({ length: count }, (_, i) => seq[i] ?? null)
}
export function prepare(p: Params, saved: any, change: () => void) {
  refresh = change
  if (saved) {
    if (
      !Array.isArray(saved) ||
      saved.length !== count ||
      saved.some(
        (g) => g && (!names.includes(g.name) || ![0, 1, 2].includes(g.t) || ![0, 1, 2].includes(g.c)),
      )
    )
      throw Error('invalid circuit')
    steps = saved
  } else preset(p)
  mount()
}
export function switchPreset(p: Params) {
  preset(p)
  mount()
  refresh()
}
function mount() {
  const root = document.getElementById('extension')!
  root.innerHTML =
    '<div id="gates">' +
    names
      .map(
        (n) =>
          '<button draggable="true" class="' + (n === selected ? 'on' : '') + '">' + n + '</button>',
      )
      .join('') +
    '<select title="控制位">' +
    [0, 1, 2].map((i) => '<option value="' + i + '">控制 q' + i + '</option>').join('') +
    '</select><button id="clear">清空</button></div><div id="wires"></div>'
  const sel = root.querySelector('select')!
  sel.value = String(control)
  sel.onchange = () => (control = +sel.value)
  root.querySelectorAll<HTMLButtonElement>('#gates [draggable]').forEach((b) => {
    b.onclick = () => {
      selected = b.textContent!
      mount()
    }
    b.ondragstart = (e) => {
      from = -1
      selected = b.textContent!
      e.dataTransfer!.setData('text/plain', selected)
    }
  })
  root.querySelector<HTMLButtonElement>('#clear')!.onclick = () => {
    steps.fill(null)
    mount()
    refresh()
  }
  const wires = root.querySelector<HTMLElement>('#wires')!
  const old = offset
  for (let q = 0; q < 3; q++) {
    const row = document.createElement('div')
    row.innerHTML = '<b>q' + q + '</b>'
    steps.forEach((g, j) => {
      const el = document.createElement('button')
      const isTarget = g?.t === q,
        isCtrl =
          g &&
          !isTarget &&
          (g.name === 'CCX' || ((g.name.startsWith('C') || g.name === 'SWAP') && g.c === q))
      el.textContent = isTarget ? g!.name : isCtrl ? (g!.name === 'SWAP' ? '×' : '●') : ''
      el.title = '第 ' + (j + 1) + ' 列 · ' + (isTarget ? '点击删除' : '点击放置')
      el.dataset.j = String(j)
      el.className = isTarget ? 'target' : isCtrl ? 'control' : ''
      if (g && (g.name.startsWith('C') || g.name === 'SWAP')) {
        const a = g.name === 'CCX' ? 0 : min(g.t, g.c),
          b = g.name === 'CCX' ? 2 : max(g.t, g.c)
        if (q >= a && q < b) el.classList.add('link')
      }
      const place = () => {
        const source = from >= 0 ? steps[from] : null
        if (source) steps[from] = null
        const c = source?.c ?? control
        steps[j] = { name: source?.name ?? selected, t: q, c: c === q ? (q + 1) % 3 : c }
        from = -1
        mount()
        refresh()
      }
      el.onclick = () => {
        from = -1
        if (isTarget || isCtrl) {
          steps[j] = null
          mount()
          refresh()
        } else place()
      }
      el.draggable = isTarget
      el.ondragstart = (e) => {
        from = j
        e.dataTransfer!.setData('text/plain', g!.name)
      }
      el.ondragover = (e) => e.preventDefault()
      el.ondrop = (e) => {
        e.preventDefault()
        if (names.includes(e.dataTransfer!.getData('text/plain'))) place()
      }
      row.append(el)
    })
    wires.append(row)
  }
  wires.scrollLeft = old
  wires.onscroll = () => (offset = wires.scrollLeft)
}
let offset = 0
export const workbench: Lab = {
  id: 11,
  title: '量子电路',
  en: 'Circuit Workbench',
  views: ['状态向量', '测量频率'],
  start: 16,
  end: 16,
  action: '重新采样',
  controls: [
    [
      'preset',
      '载入电路',
      0,
      ['GHZ 纠缠', 'DJ · 平衡', 'DJ · 常量', 'Grover · 11', 'QFT · 3 位', '空白'],
    ],
    ['input', '输入基态', 0, arr(8).map((_, j) => '|' + binary(j) + '⟩')],
    ['shots', '测量次数', 1024, 128, 4096, 128],
  ],
  draw({ p, f, c, w, h, seed }) {
    document
      .querySelectorAll<HTMLElement>('[data-j]')
      .forEach((b) => b.classList.toggle('done', +b.dataset.j! < f))
    const v = steps.slice(0, f).reduce((v, g) => (g ? operate(v, g) : v), basis(p.input)),
      P = v.map(sq)
    const E = [0, 1, 2].map((j) => entanglement(v, j)),
      rand = random(seed),
      counts = arr(8)
    for (let j = 0; j < p.shots; j++) {
      let a = rand(),
        i = 0
      while (i < 7 && a > P[i]) a -= P[i++]
      counts[i]++
    }
    const small = w < 520,
      L = 63,
      R = w - (small ? 88 : 198),
      dy = (h - 64) / 8
    label(c, '基态', 16, 28)
    label(c, p.view ? '测量频率' : '概率 |α|²', L, 28, aqua)
    if (!small) label(c, p.view ? '计数' : '复振幅 α', w - 128, 28)
    P.forEach((a, j) => {
      const y = 49 + (j + 0.5) * dy,
        value = p.view ? counts[j] / p.shots : a
      label(c, '|' + binary(j) + '⟩', 14, y, white, 13)
      c.fillStyle = '#192638'
      c.fillRect(L, y - 6, R - L, 12)
      c.fillStyle = 'rgb(' + phase(atan2(v[j][1], v[j][0])) + ')'
      c.fillRect(L, y - 6, (R - L) * value, 12)
      label(c, pct(value), R + 8, y, aqua)
      if (!small) label(c, p.view ? String(counts[j]) : cx(v[j]), w - 128, y, white)
    })
    return {
      time: f + ' / ' + count,
      metrics: [
        ['概率和', fmt(sum(P), 8)],
        ...E.map((v, j) => ['S(q' + j + ') / bit', fmt(v, 5)] as [string, string]),
      ],
      graph: { x: [0, 1, 2], lines: [[E, gold, '熵', true]], hi: 1, label: '单比特纠缠熵 · q' },
      rows: [
        ['basis', 'Re', 'Im', 'probability', 'counts'],
        ...P.map((a, i) => ['|' + binary(i) + '>', ...v[i], a, counts[i]]),
      ],
      note:
        [
          'GHZ 将 |000⟩ 变为 |000⟩ 和 |111⟩ 的等幅叠加。',
          '平衡预言机 f=x₀⊕x₁，前两位测得 11。',
          '常量 f=0，前两位测得 00。',
          '两位搜索，CZ 标记 11，一轮扩散后前两位测得 11。',
          '正号 QFT，尝试输入 |001⟩ 观察相位。',
          '从门栏拖动到线路，或选门后点击空位。',
        ][p.preset] + ' 预设说明基于默认输入与完整原电路。',
    }
  },
  observe:
    '拖入量子门或选中后点击线路。点击已有门删除，拖动可移动。每列一个门，控制位与目标重合时顺延一位，CCX 由其余两位控制。复位后逐列单步。q0 为最高位。颜色编码复振幅相位。',
  formula: String.raw`\psi_{j+1}=U_j\psi_j,\quad P(b)=|\psi_b|^2,\quad S_q=-\operatorname{Tr}(\rho_q\log_2\rho_q)`,
  derive:
    '逐门左乘初态，按其余两位求和得到单比特约化态。纯全局态下 S_q 量化该位与其余两位间的纠缠。DJ 用 |−⟩ 的相位回踢编码函数。Grover 先反转目标相位再绕均值反射。QFT 将第 k 个基矢映到 exp(2πijk/8)/√8 的各分量。',
  method:
    '固定三比特 8 维复向量，16 列。按掩码提取成对振幅，满足控制条件时应用 2×2 矩阵。CS 与 CP 分别施加 π/2 与 π/4 受控相位。每步仅有浮点舍入误差。末端重复按 Born 分布采样，无中途测量。',
  source: ['circuit', 'quantum', 'editor'],
}
