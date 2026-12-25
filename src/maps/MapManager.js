export class MapManager {
  constructor(map) { this.map = map; }

  /** Empurra o círculo para fora de obstáculos e o mantém no campo. */
  resolve(e) {
    const { width, height, rects, circles } = this.map;
    for (const c of circles) {
      const dx = e.x - c.x, dy = e.y - c.y, d = Math.hypot(dx, dy), min = e.radius + c.r;
      if (d >= min) continue;
      e.x = c.x + (d ? dx / d : 1) * min;
      e.y = c.y + (d ? dy / d : 0) * min;
    }
    for (const r of rects) {
      const nx = Math.max(r.x, Math.min(e.x, r.x + r.w)), ny = Math.max(r.y, Math.min(e.y, r.y + r.h));
      const dx = e.x - nx, dy = e.y - ny, d = Math.hypot(dx, dy);
      if (d >= e.radius) continue;
      if (d) { e.x = nx + dx / d * e.radius; e.y = ny + dy / d * e.radius; }
      else e.y = e.y < r.y + r.h / 2 ? r.y - e.radius : r.y + r.h + e.radius;
    }
    const edge = e.radius + (this.map.inset || 0);
    e.x = Math.max(edge, Math.min(width - edge, e.x));
    e.y = Math.max(edge, Math.min(height - edge, e.y));
  }

  slowAt(x, y) { return this.map.mud?.some(m => Math.hypot(x - m.x, y - m.y) < m.r) ? .55 : 1; }

  draw(ctx, view, time) {
    const { width: W, height: H, ground, outside, line } = this.map;
    const visible = (x, y, p = 60) => x > view.x - p && x < view.x + view.w + p && y > view.y - p && y < view.y + view.h + p;
    const box = (c, x, y, w, h) => { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); };
    const dot = (c, x, y, r) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); };

    box(outside, view.x, view.y, view.w, view.h);
    box(ground, 0, 0, W, H);
    const { stripe, rows, ads, lights } = this.map;
    if (stripe) for (let x = 0; x < W; x += 320) box(stripe, x, 0, 160, H);
    for (let i = 0; !stripe && i < 900; i++) {                 // manchas e pedrinhas da terra
      const x = (i * 977) % W, y = (i * 613) % H;
      if (visible(x, y)) dot(i % 3 ? '#a5622f' : '#c6824b', x, y, 3 + i % 11);
    }
    for (const m of this.map.mud || []) if (visible(m.x, m.y, m.r)) { dot('#5b3317', m.x, m.y, m.r); dot('#4a2810', m.x - 12, m.y + 8, m.r * .65); dot('#7a4a24', m.x + m.r * .3, m.y - m.r * .3, m.r * .18); }
    ctx.strokeStyle = line; ctx.lineWidth = 7;
    ctx.strokeRect(80, 60, W - 160, H - 120);
    ctx.beginPath(); ctx.moveTo(W / 2, 60); ctx.lineTo(W / 2, H - 60); ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, H / 2, 170, 0, 7); ctx.stroke();
    ctx.strokeRect(80, H / 2 - 300, 260, 600); ctx.strokeRect(W - 340, H / 2 - 300, 260, 600);

    for (const [gx, post] of [[20, 20], [W - 80, W - 20]]) { // redes das traves
      ctx.lineWidth = 2;
      for (let y = H / 2 - 110; y <= H / 2 + 110; y += 22) { ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + 60, y); ctx.stroke(); }
      box('#fff', post - 5, H / 2 - 120, 10, 240);
    }
    for (const r of this.map.rects) box(r.color || '#fff', r.x, r.y, r.w, r.h);

    for (const [y, up] of [[-130, -1], [H + 70, 1]]) {               // arquibancadas de tábua e torcida
      for (let k = 0; k < rows; k++) box(stripe ? '#777f8c' : '#8b5a2b', 200, y + up * k * 28, W - 400, 20);
      for (let i = 0; i < rows * 70; i++) {
        const x = 220 + (i % 70) * (W - 440) / 70, py = y + up * Math.floor(i / 70) * 28 + Math.sin(time * 6 + i) * 3;
        if (!visible(x, py)) continue;
        box(['#d7263d', '#1b998b', '#f4f4f4', '#3a3adb'][i % 4], x - 9, py, 18, 14);
        dot(['#f1c27d', '#c68642', '#8d5524'][i % 3], x, py - 4, 8);
      }
    }
    if (ads) for (const y of [-72, H + 40]) for (let i = 0, x = 0; x < W; x += 260, i++) {
      box(['#ffd23f', '#35e0ff', '#ff5d8f'][i % 3], x + 5, y, 250, 30);
      ctx.fillStyle = '#111'; ctx.font = 'bold 20px sans-serif'; ctx.fillText(['BOLA DE OURO', 'ÁGUA DO CRAQUE', 'CHUTE CERTO'][i % 3], x + 30, y + 22);
    }
    if (lights) for (const x of [-190, W + 190]) for (const y of [-90, H + 90]) { // refletores e bandeiras
      dot('#fff2', x, y, 130); box('#ccd', x - 30, y - 18, 60, 36);
      for (let i = 0; i < 6; i++) dot('#fffbe0', x - 20 + (i % 3) * 20, y - 8 + (i / 3 | 0) * 16, 7);
      box(x < 0 ? '#d7263d' : '#3a3adb', x - 20, y + 150 + Math.sin(time * 5) * 6, 60, 36);
    }
    ctx.strokeStyle = '#d9c3a0'; ctx.lineWidth = 3; // cerca de arame
    ctx.strokeRect(-25, -25, W + 50, H + 50);
    for (let x = -25; x <= W + 25; x += 70) { box('#4a2c17', x - 4, -34, 9, 20); box('#4a2c17', x - 4, H + 16, 9, 20); }
    if (!lights) for (const x of [-140, W + 140]) for (let y = 0; y <= H; y += 190) {
      if (!visible(x, y, 90)) continue;
      dot('#1f5c2e', x, y, 62); dot('#2f7d3b', x - 14, y - 14, 42); dot('#48a14d', x - 24, y - 24, 20);
    }
    const n = this.map.inset;
    if (n) { ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = 12; ctx.strokeRect(n, n, W - 2 * n, H - 2 * n); }
    for (const c of this.map.circles) {
      dot('#0004', c.x + 6, c.y + 8, c.r);
      if (c.type === 'rock') { dot('#6f6a66', c.x, c.y, c.r); dot('#9a948e', c.x - c.r * .25, c.y - c.r * .25, c.r * .6); }
      else if (c.type === 'tire') { dot('#222', c.x, c.y, c.r); dot('#555', c.x, c.y, c.r * .65); dot(ground, c.x, c.y, c.r * .4); }
      else { dot('#ff6b1a', c.x, c.y, c.r); dot('#fff', c.x, c.y, c.r * .6); dot('#ff6b1a', c.x, c.y, c.r * .3); }
    }
  }
}
