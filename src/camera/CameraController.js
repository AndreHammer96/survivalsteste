export class CameraController {
  x = 0; y = 0; w = 0; h = 0; zoom = 1;
  resize(width, height) {
    this.zoom = Math.max(.6, Math.min(1.4, Math.min(width, height) / 650));
    this.w = width / this.zoom; this.h = height / this.zoom;
  }
  follow(target, map) {
    const axis = (pos, view, size) => view >= size + map.margin * 2
      ? (size - view) / 2
      : Math.max(-map.margin, Math.min(size + map.margin - view, pos - view / 2));
    this.x = axis(target.x, this.w, map.width);
    this.y = axis(target.y, this.h, map.height);
  }
}
