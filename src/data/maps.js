// Coordenadas em unidades do mundo. O campo vai de (0,0) a (width,height).
const goal = (x, h) => [{ x, y: h / 2 - 120, w: 60, h: 10 }, { x, y: h / 2 + 110, w: 60, h: 10 }];
export const MAPS = {
  terrao: {
    name: 'Terrão', next: 'grama', power: 1, mini: 'gigante', boss: 'capitao', rows: 3, width: 3400, height: 2000, margin: 220,
    ground: '#b5703c', outside: '#5a331c', line: '#f3e2c4',
    rects: [...goal(20, 2000), ...goal(3320, 2000)],            // traves
    circles: [                                      // obstáculos: pneus e cones
      { x: 600, y: 350, r: 34, type: 'tire' }, { x: 1800, y: 1050, r: 34, type: 'tire' },
      { x: 1750, y: 300, r: 20, type: 'cone' }, { x: 650, y: 1100, r: 20, type: 'cone' },
    ],
  },
  grama: {
    name: 'Campo de grama', next: 'estadio', power: 1.35, enemy: 'organizado', mini: 'mascotao', boss: 'paredao',
    width: 3600, height: 2100, margin: 220, ground: '#3f9b46', stripe: '#368a3d', outside: '#28452c', line: '#fff',
    rows: 4, ads: true,
    rects: [...goal(20, 2100), ...goal(3520, 2100), { x: 800, y: 120, w: 220, h: 50, color: '#1f4fbf' }, { x: 1580, y: 120, w: 220, h: 50, color: '#d7263d' }], // bancos de reservas
    circles: [{ x: 700, y: 1100, r: 20, type: 'cone' }, { x: 1900, y: 400, r: 20, type: 'cone' }],
  },
  estadio: {
    name: 'Estádio', power: 1.8, enemy: 'ultra', mini: 'arbitro', boss: 'craque',
    width: 3800, height: 2200, margin: 260, ground: '#1f8f4a', stripe: '#2aa35a', outside: '#1b2033', line: '#fff',
    rows: 6, ads: true, lights: true,
    rects: [...goal(20, 2200), ...goal(3720, 2200)],
    circles: [{ x: 60, y: 60, r: 30, type: 'cone' }, { x: 3740, y: 2140, r: 30, type: 'cone' }],
  },
};

// pedras (bloqueiam) e barro (deixa lento), espalhados sempre nos mesmos lugares e longe do centro
for (const [n, map] of Object.values(MAPS).entries()) {
  map.mud = [];
  for (let i = 1; i <= 34; i++) {
    const x = 450 + (i * 1297 + n * 311) % (map.width - 900), y = 200 + (i * 733 + n * 157) % (map.height - 400);
    if (Math.hypot(x - map.width / 2, y - map.height / 2) < 450 || Math.hypot(x - 1000, y - 500) < 150) continue;
    if (i % 3) map.circles.push({ x, y, r: 24 + i % 4 * 9, type: 'rock' });
    else map.mud.push({ x, y, r: 90 + i % 5 * 18 });
  }
}
