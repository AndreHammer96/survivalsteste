/** Torcida atira latas quando o jogador chega perto das laterais ou do fundo. */
export class Crowd {
  timer = 3;
  constructor(random = Math.random) { this.random = random; }
  update(dt, player, map, combat) {
    if ((this.timer -= dt) > 0) return;
    this.timer = 1.5 + this.random() * 2.5;
    const edges = [
      { d: player.x, x: -30, y: player.y }, { d: map.width - player.x, x: map.width + 30, y: player.y },
      { d: player.y, x: player.x, y: -30 }, { d: map.height - player.y, x: player.x, y: map.height + 30 },
    ];
    const edge = edges.sort((a, b) => a.d - b.d)[0];
    if (edge.d > 450) return;
    const jitter = () => (this.random() - .5) * 220;
    const x = edge.x + (edge.y === player.y ? 0 : jitter()), y = edge.y + (edge.y === player.y ? jitter() : 0);
    const a = Math.atan2(player.y - y, player.x - x);
    combat.objects.get({ x, y, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300, life: 2.2, damage: 6, can: true });
  }
}
