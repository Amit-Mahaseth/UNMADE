import { palette, palettes, words } from "./palette.js";
import { clamp, lerp, distance, polygon } from "./geometry.js";

export class Machine {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.pointer = { x: 0, y: 0, active: false, down: false };
    this.time = 0;
    this.mode = 0;
    this.energy = 0.35;
    this.targetEnergy = 0.35;
    this.wordIndex = 0;
    this.fragments = [];
    this.thoughtMarks = [];
    this.fragmentPositions = [];
    this.lastTime = 0;
    this.paused = false;
    this.grainPattern = this.createGrainPattern();
    this.resize();
    this.seedFragments();
  }

  resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.canvas.width = Math.floor(this.width * ratio);
    this.canvas.height = Math.floor(this.height * ratio);
    this.canvas.style.width = `${this.width}px`;
    this.canvas.style.height = `${this.height}px`;
    this.ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  }

  createGrainPattern() {
    const grain = document.createElement("canvas");
    grain.width = 96;
    grain.height = 96;
    const context = grain.getContext("2d");
    context.fillStyle = palette.background;
    context.fillRect(0, 0, 96, 96);
    for (let i = 0; i < 180; i += 1) {
      const value = 90 + Math.floor(Math.random() * 55);
      context.fillStyle = `rgba(${value},${value},${value},${0.015 + Math.random() * 0.025})`;
      context.fillRect(Math.random() * 96, Math.random() * 96, 1, 1);
    }
    return this.ctx.createPattern(grain, "repeat");
  }

  seedFragments() {
    this.fragments = Array.from({ length: 42 }, (_, index) => ({
      angle: (index / 42) * Math.PI * 2,
      radius: 80 + Math.random() * 230,
      speed: (Math.random() * 0.35 + 0.08) * (index % 2 ? 1 : -1),
      size: 2 + Math.random() * 5,
      offset: Math.random() * 10
    }));
  }

  start() {
    this.frame = this.frame.bind(this);
    requestAnimationFrame(this.frame);
  }

  frame(now) {
    const delta = Math.min((now - (this.lastTime || now)) / 1000, 0.04);
    this.lastTime = now;
    if (!this.paused) {
      this.time += delta;
      this.energy = lerp(this.energy, this.targetEnergy, 0.045);
    }
    this.draw();
    requestAnimationFrame(this.frame);
  }

  pointerMove(event) {
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
    this.pointer.active = true;
  }

  pointerDown(event) {
    this.pointer.down = true;
    this.targetEnergy = this.targetEnergy > 0.6 ? 0.22 : 0.95;
    this.wordIndex = (this.wordIndex + 1) % words.length;
    this.burst(event.clientX, event.clientY);
    this.addThoughtMark(event.clientX, event.clientY);
  }

  keyDown(event) {
    if (event.code === "Space") {
      event.preventDefault();
      this.setMode((this.mode + 1) % 5);
    }
    if (event.key.toLowerCase() === "r") {
      this.seedFragments();
      this.targetEnergy = 0.35;
    }
    if (event.key.toLowerCase() === "n") {
      this.nextWord();
    }
    if (event.key.toLowerCase() === "p") {
      this.togglePause();
    }
  }

    setMode(mode) {
      this.mode = clamp(Number(mode), 0, 4);
    }

    setEnergy(value) {
      this.targetEnergy = clamp(Number(value), 0.1, 1);
    }

    setPalette(name) {
      const next = palettes[name] || palettes.ember;
      Object.assign(palette, next);
      this.grainPattern = this.createGrainPattern();
    }

    setWord(index) {
      this.wordIndex = clamp(Number(index), 0, words.length - 1);
    }

    nextWord() {
      this.wordIndex = (this.wordIndex + 1) % words.length;
    }

    togglePause() {
      this.paused = !this.paused;
    }

    reset() {
      this.seedFragments();
      this.targetEnergy = 0.35;
      this.energy = 0.35;
      this.mode = 0;
      this.wordIndex = 0;
      this.thoughtMarks = [];
    }

    exportPng() {
      const link = document.createElement("a");
      link.download = `unmade-${Date.now()}.png`;
      link.href = this.canvas.toDataURL("image/png");
      link.click();
    }

  burst(x, y) {
    for (let i = 0; i < 12; i += 1) {
      this.fragments.push({
        angle: Math.random() * Math.PI * 2,
        radius: 5,
        speed: 1.2 + Math.random() * 2,
        size: 2 + Math.random() * 3,
        offset: this.time,
        x,
        y,
        temporary: true
      });
    }

    this.fragments = this.fragments.slice(-90);
  }

  addThoughtMark(x, y) {
    const thoughts = [
      "WHAT IF?", "KEEP THIS", "NOT QUITE", "A TURN",
      "FOLLOW THIS", "TOO EARLY", "ANOTHER WAY", "THE MISSING PART"
    ];
    this.thoughtMarks.push({
      x, y,
      bornAt: this.time,
      text: thoughts[(this.wordIndex + this.thoughtMarks.length) % thoughts.length],
      angle: Math.random() * Math.PI * 2
    });
    this.thoughtMarks = this.thoughtMarks.slice(-7);
  }

  draw() {
    const ctx = this.ctx;
    const { width, height } = this;
    const cx = width * 0.5;
    const cy = height * 0.51;
    const pulse = Math.sin(this.time * (1.2 + this.energy)) * 0.5 + 0.5;

    ctx.fillStyle = palette.background;
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = this.grainPattern;
    ctx.fillRect(0, 0, width, height);
    this.drawGrid(ctx, width, height);
    this.drawMemoryField(ctx, cx, cy);
    this.drawOrbit(ctx, cx, cy, pulse);
    this.drawCore(ctx, cx, cy, pulse);
    this.drawFragments(ctx, cx, cy);
    this.drawTypography(ctx, width, height, cx, cy, pulse);
    this.drawThoughtMarks(ctx, cx, cy);
    this.drawSketchMarks(ctx, width, height);
    this.drawInterface(ctx, width, height);
  }

  drawGrid(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = "rgba(232,227,216,0.045)";
    ctx.lineWidth = 1;
    const step = 44;
    for (let x = 0; x < width; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
    }

    for (let y = 0; y < height; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
    }
    ctx.restore();
  }

  drawMemoryField(ctx, cx, cy) {
    ctx.save();
    ctx.strokeStyle = palette.line;
    ctx.lineWidth = 0.7;
    const positions = this.fragmentPositions;
    for (let i = 0; i < positions.length; i += 1) {
      const a = positions[i];
      for (let j = i + 1; j < positions.length; j += 1) {
        const b = positions[j];
        const d = distance(a.x, a.y, b.x, b.y);
        if (d < 92) {
          ctx.globalAlpha = clamp((92 - d) / 92, 0, 0.17);
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawOrbit(ctx, cx, cy, pulse) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * 0.08);
    for (let i = 0; i < 5; i += 1) {
      const radius = 95 + i * 39 + pulse * 9;
      ctx.beginPath();
      for (let point = 0; point <= 48; point += 1) {
        const angle = (point / 48) * Math.PI * 2;
        const wobble = Math.sin(angle * (3 + i) + this.time * 0.25) * (1.4 + i * 0.22);
        const px = Math.cos(angle) * (radius + wobble) * (1 + i * 0.09);
        const py = Math.sin(angle) * (radius * 0.52 + wobble) + Math.sin(angle * 2) * 7;
        if (point === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.strokeStyle = i === 2 ? "rgba(230,90,50,0.55)" : palette.line;
      ctx.lineWidth = i === 2 ? 1.5 : 1;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawCore(ctx, cx, cy, pulse) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(this.time * (this.mode === 1 ? 0.6 : this.mode === 3 ? -0.42 : 0.18));
    const radius = 42 + pulse * 13 + this.energy * 12;
    ctx.shadowBlur = 38 + pulse * 20;
    ctx.shadowColor = palette.glow;
    ctx.fillStyle = palette.accent;
    const sides = this.mode === 2 ? 3 : this.mode === 4 ? 8 : 6;
    ctx.beginPath();
    for (let i = 0; i < sides; i += 1) {
      const angle = this.time * 0.2 + (Math.PI * 2 * i) / sides;
      const imperfect = radius + Math.sin(i * 4.7 + this.time) * 4;
      const px = Math.cos(angle) * imperfect;
      const py = Math.sin(angle) * imperfect;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = palette.paper;
    ctx.lineWidth = 1;
    polygon(ctx, 0, 0, radius + 17, 6, -this.time * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  drawFragments(ctx, cx, cy) {
    ctx.save();
    this.fragmentPositions = [];
    for (const fragment of this.fragments) {
      fragment.angle += fragment.speed * (this.mode === 3 ? 0.006 : this.mode === 4 ? 0.001 : 0.002);
      const originX = fragment.temporary ? fragment.x : cx;
      const originY = fragment.temporary ? fragment.y : cy;
      if (fragment.temporary) fragment.radius += fragment.speed;
      const radius = fragment.radius + Math.sin(this.time + fragment.offset) * 8;
      const weave = this.mode === 4 ? Math.sin(fragment.angle * 3 + this.time) * 38 : 0;
      const vortex = this.mode === 3 ? fragment.radius * 0.18 : 0;
      const x = originX + Math.cos(fragment.angle + this.time * 0.1) * (radius + weave) + vortex;
      const y = originY + Math.sin(fragment.angle + this.time * 0.1) * radius * (this.mode === 1 ? 0.82 : 0.58);
      this.fragmentPositions.push({ x, y });
      const d = this.pointer.active ? distance(x, y, this.pointer.x, this.pointer.y) : 999;
      const pull = d < 150 ? (150 - d) / 150 : 0;
      ctx.fillStyle = fragment.temporary ? palette.accent : palette.paper;
      ctx.globalAlpha = clamp(0.35 + pull * 0.65, 0.2, 0.95);
      ctx.beginPath();
      ctx.arc(x + (this.pointer.x - x) * pull * 0.08, y + (this.pointer.y - y) * pull * 0.08, fragment.size + pull * 2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawTypography(ctx, width, height, cx, cy, pulse) {
    ctx.save();
    ctx.textBaseline = "middle";
    ctx.fillStyle = palette.paper;
    ctx.textAlign = "center";
    const word = words[this.wordIndex];
    const wordScale = clamp(12 / Math.max(word.length, 12), 0.38, 1);
    const wordSize = clamp(width * 0.105, 58, 150) * wordScale;
    ctx.font = `900 ${wordSize}px Arial Black, Arial, sans-serif`;
    ctx.globalAlpha = 0.92;
    ctx.fillText(word, cx, cy + 5);
    const stateNames = [
      "QUESTIONING / OPEN", "DRIFTING / UNRESOLVED", "BREAKING / RECOMBINING",
      "COLLAPSING / SEARCHING", "WEAVING / CONNECTING"
    ];
    ctx.font = "10px monospace";
    ctx.fillStyle = palette.accent;
    ctx.globalAlpha = 0.9;
    ctx.fillText(`CURRENT STATE / ${stateNames[this.mode]}`, cx, cy + 78);
    ctx.fillStyle = palette.muted;
    ctx.fillText("THE IDEA IS NOT FINISHED. IT IS STILL RESPONDING.", cx, cy + 96);
    ctx.globalAlpha = 0.13 + pulse * 0.08;
    ctx.font = `900 ${wordSize}px Arial Black, Arial, sans-serif`;
    ctx.fillText(word, cx + Math.sin(this.time) * 5, cy + 5);
    ctx.globalAlpha = 1;
    ctx.textAlign = "left";
    ctx.font = "11px monospace";
    ctx.fillStyle = palette.muted;
    ctx.fillText("AN EXPERIMENT IN BECOMING", 28, 34);
    ctx.textAlign = "right";
    ctx.fillText("STUDY 001 / 2026", width - 28, 34);
    ctx.textAlign = "center";
    ctx.fillStyle = palette.accent;
    ctx.fillText("NOT A FINISHED THING — A THING IN MOTION", cx, height - 42);
    ctx.restore();
  }

  drawThoughtMarks(ctx, cx, cy) {
    ctx.save();
    ctx.font = "9px monospace";
    ctx.textBaseline = "middle";
    for (const mark of this.thoughtMarks) {
      const age = this.time - mark.bornAt;
      const alpha = clamp(1 - age / 18, 0, 0.75);
      if (alpha <= 0) continue;
      const wobble = Math.sin(this.time * 0.7 + mark.angle) * 4;
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = palette.accent;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(mark.x, mark.y);
      ctx.quadraticCurveTo((mark.x + cx) * 0.5 + wobble, (mark.y + cy) * 0.5, cx, cy);
      ctx.stroke();
      ctx.fillStyle = palette.paper;
      ctx.textAlign = mark.x < cx ? "right" : "left";
      ctx.fillText(mark.text, mark.x + (mark.x < cx ? -12 : 12), mark.y);
      ctx.fillStyle = palette.accent;
      ctx.beginPath();
      ctx.arc(mark.x, mark.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.globalAlpha = 1;
    ctx.restore();
  }

  drawSketchMarks(ctx, width, height) {
    ctx.save();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 0.65;
    ctx.globalAlpha = 0.28;
    const marks = [
      [width * .28, height * .28, 34, .2],
      [width * .72, height * .31, 25, -.5],
      [width * .69, height * .73, 42, .7],
      [width * .31, height * .68, 22, -1.1]
    ];
    for (const [x, y, size, tilt] of marks) {
      ctx.beginPath();
      ctx.ellipse(x, y, size, size * .42, tilt, .15, Math.PI * 1.72);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(x - size * .7, y + size * .2);
      ctx.quadraticCurveTo(x, y - size * .25, x + size * .8, y + size * .1);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawInterface(ctx, width, height) {
    ctx.save();
    ctx.font = "11px monospace";
    ctx.fillStyle = palette.muted;
    ctx.textAlign = "left";
    ctx.fillText("CLICK  /  DISTURB THE SYSTEM", 28, height - 76);
    ctx.fillText("SPACE  /  CHANGE BEHAVIOUR", 28, height - 58);
    ctx.textAlign = "right";
    ctx.fillText("N  /  NEW WORD", width - 28, height - 76);
    ctx.fillText("R  /  REBUILD", width - 28, height - 58);
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(width - 28, height - 30);
    ctx.lineTo(width - 28 - this.energy * 90, height - 30);
    ctx.stroke();
    ctx.restore();
  }
}
