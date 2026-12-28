// 빛: 장소마다 그늘(곱하기)과 빛(더하기)을 한 장씩 미리 그려 두고 화면 위에 겹친다
function lightOf(m, lamps = []) {
  if (m.light) return m.light; const sheet = f => { const c = document.createElement('canvas'); c.width = 480; c.height = 270; c.lw = 480; c.lh = 270; f(c.getContext('2d')); // 화면 크기로 미리 늘려 두면 매번 늘리지 않아 빠르다
    const o = document.createElement('canvas'); o.width = 960; o.height = 540; o.lw = 480; o.lh = 270; const q = o.getContext('2d'); q.drawImage(c, 0, 0, 960, 540); return o; };
  const rad = (q, x, y, sx, sy, r, S) => { q.save(); q.translate(x, y); q.scale(sx, sy); const G = q.createRadialGradient(0, 0, 0, 0, 0, r); S.forEach(([k, v]) => G.addColorStop(k, v)); q.fillStyle = G; q.fillRect(-2000, -2000, 4000, 4000); q.restore(); };
  const beam = (q, P, y0, y1, c) => { const G = q.createLinearGradient(P[0][0], y0, P[2][0], y1); G.addColorStop(0, c); G.addColorStop(1, 'rgba(255,190,100,0)'); q.fillStyle = G; q.beginPath(); P.forEach((p, i) => i ? q.lineTo(...p) : q.moveTo(...p)); q.fill(); };
  if (m.out) { const sx = (m.sun ?? 186) / 2, mid = sx + (240 - sx) * .5; return m.light = {
    dark: sheet(q => rad(q, mid, 125, 1, .72, 330, [[0, '#fffaf0'], [.35, '#fbf0e4'], [.7, '#c8c2c8'], [1, '#8a8aa4']])),
    glow: sheet(q => { q.globalCompositeOperation = 'lighter'; rad(q, sx, 44, 1.15, 1, 112, [[0, 'rgba(255,212,130,.58)'], [.35, 'rgba(255,172,96,.24)'], [1, 'rgba(255,140,70,0)']]); rad(q, mid, 102, 1.5, .55, 165, [[0, 'rgba(255,190,110,.13)'], [.5, 'rgba(255,180,100,.06)'], [1, 'rgba(255,170,90,0)']]); q.filter = 'blur(3px)'; const d = sx > 260 ? -1 : 1; for (const [x, w, X, V, a] of [[-10, 11, 5, 26, .17], [2, 13, 55, 32, .19], [13, 10, 107, 30, .13]]) beam(q, [[sx + x * d, 42], [sx + (x + w) * d, 42], [sx + (X + V) * d, 138], [sx + X * d, 138]], 42, 138, `rgba(255,210,130,${a})`); }) }; }
  if (m.camp) return m.light = {
    dark: sheet(q => { rad(q, 240, 170, 1, .7, 330, [[0, '#dcc0b8'], [.45, '#b49aa8'], [1, '#5c5884']]); for (const [x, y, r] of lamps) rad(q, x, y, 1.15, .8, r, [[0, 'rgba(255,240,214,1)'], [.4, 'rgba(255,226,186,.72)'], [1, 'rgba(255,214,170,0)']]); }),
    night: sheet(q => { q.fillStyle = '#4c5488'; q.fillRect(0, 0, 480, 270); for (const [x, y, r] of lamps) rad(q, x, y, 1.15, .8, r, [[0, 'rgba(255,236,206,1)'], [.4, 'rgba(255,214,170,.62)'], [1, 'rgba(255,200,150,0)']]); }),
    glow: sheet(q => { q.globalCompositeOperation = 'lighter'; for (const [x, y, r, w] of lamps) rad(q, x, y, 1.1, .85, r * .8, w ? [[0, 'rgba(255,206,110,.3)'], [1, 'rgba(255,190,90,0)']] : [[0, 'rgba(255,168,70,.42)'], [.4, 'rgba(255,130,50,.16)'], [1, 'rgba(255,110,40,0)']]); }), fire: 1 };
  return m.light = {
    dark: sheet(q => { rad(q, 232, 150, 1, .82, 250, [[0, '#fff2e2'], [.4, '#ecd8ce'], [.75, '#aa98ac'], [1, '#6c6488']]); }),
    glow: sheet(q => { q.globalCompositeOperation = 'lighter'; rad(q, 240, 92, 1.5, .6, 120, [[0, 'rgba(255,190,110,.14)'], [1, 'rgba(255,170,90,0)']]); q.beginPath(); q.rect(92, 34, 296, 214); q.clip(); q.filter = 'blur(2px)'; for (const [a, w] of [[330, 24], [356, 22]]) beam(q, [[a + 6, 50], [a + w + 6, 50], [a + w - 106, 248], [a - 106, 248]], 50, 248, 'rgba(255,206,130,.3)'); }) }; }
