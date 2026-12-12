const shapes: Record<string, string> = {
  1: 'M3 6q5 6 0 12M8 3v4m0 3v4m0 3v4M12 6q6 4 0 8M12 10q6 4 0 8M17 3q9 9 0 18',
  2: 'M2 15c3 0 2-9 5-9s1 10 5 10 2-5 5-5 1 4 5 4M10 20V4h4v16',
  3: 'M2 5h3v14h14V5h3M7 14q5-14 10 0',
  4: 'M2 12h3c3 0 1-8 4-8s2 16 5 16 1-8 5-8h3',
  5: 'M2 12a10 4 30 1 0 20 0 10 4 30 1 0-20 0M2 12a10 4 -30 1 0 20 0 10 4 -30 1 0-20 0M12 11a1 1 0 1 0 .01 0',
  6: 'M3 20V4m0 16h18M5 17c5 0 3-13 7-13s2 13 8 13',
  7: 'M5 13a7 4 0 1 0 14 0 7 4 0 1 0-14 0M9 21 15 3l-4 3m4-3 2 5',
  8: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M3 12a9 3 0 1 0 18 0 9 3 0 1 0-18 0M12 12l5-8',
  9: 'M10 8C1-2-2 24 9 15l6-7c11-9 8 17-1 7',
  10: 'M12 3a9 9 0 1 0 0 18M13 6h2m2-1h1m0 4h2m-6 2h1m4 3h2m-7 2h2m1 3h1',
  11: 'M2 7h4m6 0h10M2 17h11m6 0h3M6 4h6v6H6zM13 14h6v6h-6zM16 7v7',
  save: 'M4 3h13l3 3v15H4zM8 3v6h8V3M8 21v-7h8v7',
  folder: 'M3 6v13h17l2-10H6L3 19M3 10V4h7l2 2h7v3',
  down: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  arrow: 'M6 9l6 6 6-6',
  reset: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
  next: 'M5 5v14l10-7zM19 5v14',
  play: 'M6 4v16l13-8z',
  pause: 'M7 5v14m9-14v14',
  expand: 'M4 10V4h6m4 0h6v6M4 14v6h6m4 0h6v-6',
  focus: 'M5 12a7 7 0 1 0 14 0 7 7 0 1 0-14 0M12 2v5m0 10v5M2 12h5m10 0h5',
  sliders: 'M3 7h4m4 0h10M3 17h11m4 0h3M7 5h4v4H7zM14 15h4v4h-4z',
  graph: 'M3 4v16h18M6 15c4 0 3-10 6-10s1 10 8 10',
  menu: 'M3 6h18M3 12h18M3 18h18',
  book: 'M3 5q5-2 9 1 4-3 9-1v14q-5-2-9 1-4-3-9-1zM12 6v14',
  mouse: 'M6 9a6 6 0 0 1 12 0v6a6 6 0 0 1-12 0zM12 7v3',
  info: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 11v5M12 7v.5',
}
export const icon = (id: string | number) =>
  '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
  shapes[id] +
  '"/></svg>'
