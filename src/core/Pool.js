export class Pool {
  constructor(size) { this.items = Array.from({ length: size }, () => ({ active: false })); }
  get(props) {
    const item = this.items.find(i => !i.active);
    return item ? Object.assign(item, props, { active: true }) : null;
  }
  each(fn) { for (const i of this.items) if (i.active) fn(i); }
  clear() { for (const i of this.items) i.active = false; }
  get count() { return this.items.reduce((n, i) => n + i.active, 0); }
}
