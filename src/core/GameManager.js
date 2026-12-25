export class GameManager {
  state = 'menu';
  time = 0;
  constructor(bus) { this.bus = bus; }
  setState(state) { this.state = state; this.bus.emit('state', state); }
  play() {
    if (['menu', 'over', 'won'].includes(this.state)) { this.time = 0; this.bus.emit('reset'); }
    this.setState('playing');
  }
  pause() { if (this.state === 'playing') this.setState('paused'); }
  levelUp() { this.setState('levelup'); }
  resume() { this.setState('playing'); } // continua sem reiniciar a partida
  toggle() { this.state === 'playing' ? this.pause() : this.play(); }
  update(dt) { if (this.state === 'playing') this.time += dt; }
}
