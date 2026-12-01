// Keyboard + mouse input, normalised to one small state object the game
// loop reads each frame. Mouse steers the ship (with keyboard as an equal
// alternative), click or Space fires, P pauses, M mutes, R restarts.
export class Input {
  constructor(canvas) {
    this.left = false;
    this.right = false;
    this.up = false;
    this.down = false;
    this.firing = false;
    this.mouseX = null;   // canvas-space coordinates, null until moved
    this.mouseY = null;
    this.mouseDown = false;
    this.pressed = new Set(); // edge-triggered keys, consumed by the game
    this._canvas = canvas;

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      this.pressed.add(e.code);
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') this.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.down = true;
      if (e.code === 'Space') { this.firing = true; e.preventDefault(); }
      if (e.code === 'ArrowUp' || e.code === 'ArrowDown') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') this.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') this.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') this.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') this.down = false;
      if (e.code === 'Space') this.firing = false;
    });
    canvas.addEventListener('mousemove', (e) => {
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouseDown = true;
      this.firing = true;
      const r = canvas.getBoundingClientRect();
      this.mouseX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouseY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.pressed.add('MouseClick');
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
      if (!this._spaceHeld()) this.firing = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  _spaceHeld() {
    return false; // Space state is tracked by keydown/keyup above; mouse release alone stops firing.
  }

  // True once for the frame the key (or click) went down, then cleared.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }
}
