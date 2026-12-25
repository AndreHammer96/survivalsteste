/** Personagem visto de frente, para o lobby e a seleção. */
export function drawHero(canvas, c) {
  const ctx = canvas.getContext('2d'), { shirt, shorts, skin, hair } = c.colors, keeper = c.startSkill === 'reposicao';
  canvas.width = 240; canvas.height = 320;
  const oval = (color, x, y, rx, ry, line = true) => {
    ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, 7); ctx.fill(); if (line) ctx.stroke();
  };
  const box = (color, x, y, w, h, r = 10) => { ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect?.(x, y, w, h, r); ctx.fill(); ctx.stroke(); };
  ctx.strokeStyle = '#1a0f08'; ctx.lineWidth = 4;
  oval('#0006', 120, 298, 80, 14, false);
  for (const x of [88, 128]) { box(skin, x, 228, 24, 44); box('#fff', x, 252, 24, 28, 6); oval('#222', x + 12, 286, 22, 13); }
  box(shorts, 80, 200, 80, 42);
  for (const [x, hx] of [[52, 58], [164, 182]]) { box(shirt, x, 142, 24, 38); box(skin, x + 2, 176, 20, 32); oval(keeper ? '#d8ff3b' : skin, x + 12, 212, keeper ? 20 : 12, keeper ? 20 : 12); }
  box(shirt, 72, 136, 96, 74, 18);
  ctx.fillStyle = '#fff'; ctx.font = 'bold 34px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText(keeper ? '1' : String(c.name.length), 120, 186);
  oval(hair, 120, 70, 66, 60);
  oval(skin, 120, 90, 56, 54);
  ctx.fillStyle = hair; ctx.beginPath(); // topete espetado
  [[62, 74], [60, 40], [82, 42], [88, 12], [112, 30], [140, 2], [148, 30], [186, 18], [172, 46], [192, 54], [176, 76], [150, 48], [110, 58]]
    .forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x, y));
  ctx.closePath(); ctx.fill(); ctx.stroke();
  for (const x of [99, 141]) { oval('#fff', x, 88, 12, 15); oval('#1a0f08', x, 91, 6, 8, false); ctx.beginPath(); ctx.lineWidth = 7; ctx.moveTo(x - 14, x < 120 ? 66 : 74); ctx.lineTo(x + 14, x < 120 ? 74 : 66); ctx.stroke(); }
  ctx.lineWidth = 4; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(122, 112, 20, .15, Math.PI - .5); ctx.closePath(); ctx.fill(); ctx.stroke();
}
