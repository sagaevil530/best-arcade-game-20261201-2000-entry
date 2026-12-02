// Input — keyboard state with edge detection plus mouse position/buttons,
// translated from screen pixels into the game's 1280x720 logical space.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 640;
    this.mouseY = 360;
    this.mouseDown = false;
    this.mouseClicked = false;
    this.anyKey = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) {
        this.keys.add(event.code);
        this.pressed.add(event.code);
        this.anyKey = true;
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keys.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.mouseDown = false;
    });
    canvas.addEventListener('mousemove', (event) => this.updateMouse(event));
    canvas.addEventListener('mousedown', (event) => {
      this.updateMouse(event);
      this.mouseDown = true;
      this.mouseClicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouseDown = false;
    });
  }

  updateMouse(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseX = ((event.clientX - rect.left) / rect.width) * 1280;
    this.mouseY = ((event.clientY - rect.top) / rect.height) * 720;
  }

  isDown(code) {
    return this.keys.has(code);
  }

  // True once, on the frame the key went down.
  wasPressed(code) {
    return this.pressed.has(code);
  }

  get moveX() {
    let x = 0;
    if (this.isDown('KeyA') || this.isDown('ArrowLeft')) x -= 1;
    if (this.isDown('KeyD') || this.isDown('ArrowRight')) x += 1;
    return x;
  }

  get moveY() {
    let y = 0;
    if (this.isDown('KeyW') || this.isDown('ArrowUp')) y -= 1;
    if (this.isDown('KeyS') || this.isDown('ArrowDown')) y += 1;
    return y;
  }

  get firing() {
    return this.mouseDown || this.isDown('KeyJ') || this.isDown('KeyZ');
  }

  // Call at the end of every frame so edges fire exactly once.
  endFrame() {
    this.pressed.clear();
    this.mouseClicked = false;
    this.anyKey = false;
  }
}
