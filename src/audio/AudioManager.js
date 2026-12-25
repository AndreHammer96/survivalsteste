// Sons sintetizados com WebAudio (sem arquivos externos). [frequência inicial, final, duração, onda]
const SOUNDS = {
  kick: [220, 60, .09, 'triangle'], hit: [300, 120, .05, 'square'], boom: [120, 30, .35, 'sawtooth'],
  kill: [500, 150, .1, 'square'], hurt: [200, 70, .25, 'sawtooth'], item: [500, 1000, .15, 'sine'],
  level: [400, 1200, .4, 'triangle'], boss: [90, 60, .9, 'sawtooth'], victory: [500, 1000, .8, 'square'], defeat: [300, 60, 1, 'triangle'],
};
const MUSIC = [110, 0, 165, 110, 131, 0, 196, 165];

export class AudioManager {
  last = {}; beat = 0; playing = false;
  constructor(settings, Context) { Object.assign(this, { settings, Context }); }
  /** Navegadores só liberam áudio após um clique ou toque. */
  unlock() {
    if (!this.Context) return;
    if (!this.ctx) {
      this.ctx = new this.Context();
      setInterval(() => {
        const f = MUSIC[this.beat++ % MUSIC.length];
        if (this.playing && f) this.tone([f, f, .2, 'triangle'], this.settings.music * .12);
      }, 250);
    }
    this.ctx.resume();
  }
  tone([from, to, time, type], volume) {
    if (!this.ctx || volume <= 0) return;
    const t = this.ctx.currentTime, o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + time);
    g.gain.setValueAtTime(volume, t); g.gain.exponentialRampToValueAtTime(.001, t + time);
    o.connect(g); g.connect(this.ctx.destination); o.start(t); o.stop(t + time);
  }
  play(name) {
    const now = this.ctx?.currentTime;
    if (now === undefined || now - (this.last[name] ?? -1) < .07) return; // evita sons empilhados
    this.last[name] = now;
    this.tone(SOUNDS[name], this.settings.sfx * .18);
  }
}
