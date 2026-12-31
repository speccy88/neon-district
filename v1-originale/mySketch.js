/*
 * NEON DISTRICT — an original, walkable ASCII city for p5.js.
 * Paste this entire file into sketch.js in the p5.js Web Editor.
 * No images, fonts, models, shaders, packages, or other sketch files needed.
 *
 * Implementation: height-field grid + multi-hit DDA raycasting + a depth
 * buffer per character. Cars, people, trees and lamps are ASCII billboards.
 * The p5.js P2D canvas draws a cached glyph atlas through drawingContext.
 * This is a ground-level 2.5D renderer, not a general-purpose 3D engine.
 * Original code: MIT License; see LICENSE.txt.
 */
'use strict';

// ----------------------- Things to experiment with ------------------------
const SETTINGS = {
  seed: 5150,
  blocks: 6,                 // 6 × 6 city blocks; each block is 16 map cells
  maxColumns: 188,           // More columns = finer ASCII, more CPU work
  minGlyphWidth: 7,
  glyphAspect: 1.72,         // Character cell height / width
  fovDegrees: 76,            // Horizontal field of view
  maxDistance: 74,
  walkSpeed: 3.5,
  runMultiplier: 1.9,
  eyeHeight: 1.55,
  playerRadius: 0.22,
  rain: true,
  targetFPS: 45,
};

const NEON = [
  [75, 226, 244],            // cyan
  [255, 107, 184],           // pink
  [255, 196, 111],           // amber
  [104, 229, 163],           // green
  [161, 145, 250],           // lavender
  [121, 154, 187],           // cool architecture
  [218, 237, 237],           // white light
];
const SIGNS = ['NEON', 'DATA', 'NOVA', 'CAFE', 'BYTE', 'RAMEN', 'HOTEL'];
const TAU_CITY = Math.PI * 2;
const clampCity = (n, lo, hi) => Math.max(lo, Math.min(hi, n));
const modCity = (n, m) => ((n % m) + m) % m;
function hashCity(a, b = 0, c = 0) {
  let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263)
    ^ Math.imul(c | 0, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
function rngCity(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ------------------------------ World data -------------------------------
class CityWorld {
  constructor(seed = SETTINGS.seed) {
    this.seed = seed >>> 0;
    this.size = SETTINGS.blocks * 16;
    this.grid = new Int16Array(this.size * this.size); // 0 = open space
    this.buildings = [null];
    this.actors = [];
    this.build();
  }
  idAt(x, y) {
    x = Math.floor(x); y = Math.floor(y);
    return x < 0 || y < 0 || x >= this.size || y >= this.size
      ? -1 : this.grid[y * this.size + x];
  }
  addBuilding(x, y, w, d, h, tint, sign) {
    const b = { id: this.buildings.length, x, y, w, d, h, tint, sign };
    this.buildings.push(b);
    for (let yy = y; yy < y + d; yy++) {
      for (let xx = x; xx < x + w; xx++) this.grid[yy * this.size + xx] = b.id;
    }
    return b;
  }
  build() {
    const rnd = rngCity(this.seed);
    const B = 16; // Fixed street/parcel geometry; six cells of road per block.
    for (let by = 0; by < SETTINGS.blocks; by++) {
      for (let bx = 0; bx < SETTINGS.blocks; bx++) {
        const ox = bx * B, oy = by * B;
        // Four parcels per block, with a narrow walkable alley between them.
        for (let py = 0; py < 2; py++) for (let px = 0; px < 2; px++) {
          const x = ox + 7 + px * 4, y = oy + 7 + py * 4;
          const tall = rnd() > 0.76;
          const h = tall ? 10 + rnd() * 12 : 3 + rnd() * 7;
          this.addBuilding(x, y, 3, 3, h, Math.floor(rnd() * 5),
            SIGNS[Math.floor(rnd() * SIGNS.length)]);
        }
        // A sidewalk loop around each block, outside all building footprints.
        for (let j = 0; j < 2; j++) {
          const t = rnd() * 36;
          const a = { type: 'person', bx: ox, by: oy, t,
            speed: 0.5 + rnd() * 0.45, tint: Math.floor(rnd() * 5), phase: rnd() * 6 };
          this.setPedestrianPosition(a);
          this.actors.push(a);
        }
        for (const [dx, dy] of [[8.1, 6.35], [14.2, 15.6]]) {
          this.actors.push({type: 'tree', x: ox + dx, y: oy + dy,
            tint: 3, h: 2.4 + rnd() * 0.6, phase: rnd() * 6});
        }
        this.actors.push({type: 'lamp', x: ox + 6.35, y: oy + 6.35, tint: 2, h: 3.2});
      }
    }
    // Independent lane-following traffic: two directions on both road axes.
    for (let lane = 0; lane < SETTINGS.blocks; lane++) {
      for (let dir = 0; dir < 4; dir++) {
        const horizontal = dir < 2;
        const sign = dir % 2 === 0 ? 1 : -1;
        const fixed = lane * B + (sign > 0 ? 4.25 : 1.75);
        for (let j = 0; j < 2; j++) {
          const pos = rnd() * (this.size - 2) + 1;
          this.actors.push({type: 'car', x: horizontal ? pos : fixed,
            y: horizontal ? fixed : pos, horizontal, direction: sign,
            speed: 2 + rnd() * 1.1, tint: Math.floor(rnd() * 5), phase: rnd()});
        }
      }
    }
  }
  setPedestrianPosition(a) {
    const t = modCity(a.t, 36), side = Math.floor(t / 9), u = t % 9;
    const loX = a.bx + 6.45, loY = a.by + 6.45;
    a.x = side === 0 ? loX + u : side === 1 ? loX + 9
      : side === 2 ? loX + 9 - u : loX;
    a.y = side === 0 ? loY : side === 1 ? loY + u
      : side === 2 ? loY + 9 : loY + 9 - u;
  }
  update(dt) {
    for (const a of this.actors) {
      if (a.type === 'person') {
        a.t = modCity(a.t + a.speed * dt, 36);
        this.setPedestrianPosition(a);
      } else if (a.type === 'car') {
        const key = a.horizontal ? 'x' : 'y';
        a[key] = 0.5 + modCity(a[key] - 0.5 + a.direction * a.speed * dt, this.size - 1);
      }
    }
  }
  canWalk(x, y, radius = SETTINGS.playerRadius) {
    if (!Number.isFinite(x) || !Number.isFinite(y) ||
        x < radius || y < radius || x > this.size - radius || y > this.size - radius) return false;
    for (let yy = Math.floor(y - radius); yy <= Math.floor(y + radius); yy++) {
      for (let xx = Math.floor(x - radius); xx <= Math.floor(x + radius); xx++) {
        if (this.idAt(xx, yy) <= 0) continue;
        const dx = x - clampCity(x, xx, xx + 1);
        const dy = y - clampCity(y, yy, yy + 1);
        if (dx * dx + dy * dy < radius * radius) return false;
      }
    }
    return true;
  }
  move(camera, dx, dy) {
    // Substeps prevent tunnelling. Separating axes lets you slide along walls.
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 0.1));
    for (let i = 0; i < steps; i++) {
      if (this.canWalk(camera.x + dx / steps, camera.y)) camera.x += dx / steps;
      if (this.canWalk(camera.x, camera.y + dy / steps)) camera.y += dy / steps;
    }
  }
}

/**
 * Walk cell boundaries using DDA (digital differential analysis).
 * rx, ry are intentionally NOT normalized. They equal forward + camera-plane
 * offset, so t is forward camera depth, not radial distance: no fisheye bulge.
 * Continue beyond the first building so tall distant buildings remain visible.
 */
function castCityRay(world, x, y, rx, ry, maxDepth = SETTINGS.maxDistance) {
  if (!Number.isFinite(rx) || !Number.isFinite(ry) || (rx === 0 && ry === 0)) return [];
  let mx = Math.floor(x), my = Math.floor(y);
  const sx = rx < 0 ? -1 : 1, sy = ry < 0 ? -1 : 1;
  const dx = rx === 0 ? Infinity : Math.abs(1 / rx);
  const dy = ry === 0 ? Infinity : Math.abs(1 / ry);
  let tx = rx === 0 ? Infinity : (rx < 0 ? x - mx : mx + 1 - x) * dx;
  let ty = ry === 0 ? Infinity : (ry < 0 ? y - my : my + 1 - y) * dy;
  let previous = world.idAt(mx, my);
  const hits = [];
  for (let step = 0; step < world.size * 3; step++) {
    let t, side;
    if (tx < ty) { t = tx; tx += dx; mx += sx; side = 0; }
    else { t = ty; ty += dy; my += sy; side = 1; }
    if (t > maxDepth) break;
    const id = world.idAt(mx, my);
    if (id < 0) break;
    if (id > 0 && id !== previous) {
      hits.push({t: Math.max(t, 0.001), id, side,
        u: side === 0 ? y + ry * t : x + rx * t});
    }
    previous = id;
  }
  return hits;
}

// --------------------- ASCII screen and depth buffer ---------------------
class AsciiCityScreen {
  constructor(w, h) { this.resize(w, h); }
  resize(w, h) {
    this.w = w; this.h = h;
    this.cols = Math.max(24, Math.min(SETTINGS.maxColumns, Math.floor(w / SETTINGS.minGlyphWidth)));
    this.cw = w / this.cols;
    this.ch = this.cw * SETTINGS.glyphAspect;
    this.rows = Math.max(12, Math.ceil(h / this.ch));
    this.focalPixels = w / (2 * Math.tan(SETTINGS.fovDegrees * Math.PI / 360));
    this.focalY = this.focalPixels / this.ch;
    this.depth = new Float64Array(this.cols * this.rows);
    this.glyph = new Uint8Array(this.depth.length);
    this.ink = new Uint8Array(this.depth.length);
    this.makeAtlas();
  }
  makeAtlas() {
    if (this.atlas) this.atlas.remove();
    this.aw = Math.ceil(this.cw) + 2; this.ah = Math.ceil(this.ch) + 2;
    // p5.Graphics is used as a cache; glyphs are drawn only when it is rebuilt.
    this.atlas = createGraphics(95 * this.aw, NEON.length * 8 * this.ah);
    this.atlas.pixelDensity(1);
    const ctx = this.atlas.drawingContext;
    ctx.font = `${Math.floor(this.ch * 0.96)}px monospace`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    for (let hue = 0; hue < NEON.length; hue++) for (let shade = 0; shade < 8; shade++) {
      const level = 0.10 + (shade / 7) ** 0.85 * 0.90;
      const rgb = NEON[hue].map(n => Math.round(n * level));
      ctx.fillStyle = `rgb(${rgb.join(',')})`;
      const y = (hue * 8 + shade) * this.ah;
      for (let i = 0; i < 95; i++) {
        ctx.fillText(String.fromCharCode(i + 32), i * this.aw + this.aw / 2,
          y + this.ah / 2, this.cw + 0.5);
      }
    }
  }
  clear() { this.depth.fill(Infinity); this.glyph.fill(0); this.ink.fill(0); }
  put(c, r, z, ch, tint, light) {
    if (c < 0 || r < 0 || c >= this.cols || r >= this.rows || !ch || ch === ' ') return;
    const i = r * this.cols + c;
    if (z >= this.depth[i]) return;
    this.depth[i] = z;
    this.glyph[i] = ch.charCodeAt(0) - 32;
    this.ink[i] = tint * 8 + Math.round(clampCity(light, 0, 1) * 7);
  }
  fog(z, light = 1) { return light * Math.exp(-z * 0.021); }
  // A camera-space projection helper, also exposed to the test suite.
  project(camera, x, y, z = 0) {
    const dx = x - camera.x, dy = y - camera.y;
    const depth = dx * Math.cos(camera.yaw) + dy * Math.sin(camera.yaw);
    const right = -dx * Math.sin(camera.yaw) + dy * Math.cos(camera.yaw);
    if (depth <= 0.04) return null;
    return {depth, c: this.cols / 2 + right * this.focalPixels / (depth * this.cw),
      r: this.horizon + (this.eye - z) * this.focalY / depth};
  }
  render(world, camera, time, rain) {
    this.clear();
    this.eye = SETTINGS.eyeHeight; // Constant eye height: no nausea-inducing head bob.
    this.horizon = this.rows * (0.47 + camera.pitch);
    const cos = Math.cos(camera.yaw), sin = Math.sin(camera.yaw);
    const plane = Math.tan(SETTINGS.fovDegrees * Math.PI / 360);
    for (let c = 0; c < this.cols; c++) {
      const across = (2 * (c + 0.5) / this.cols - 1) * plane;
      const rx = cos - sin * across, ry = sin + cos * across;
      this.drawSkyAndGround(c, rx, ry, camera, world, time);
      for (const hit of castCityRay(world, camera.x, camera.y, rx, ry)) {
        this.drawFacade(c, hit, world.buildings[hit.id], time);
      }
    }
    // Depth testing, not draw order, decides which actor/building is in front.
    for (const a of world.actors) this.drawActor(a, camera, time);
    if (rain) this.drawRain(time);
  }
  drawSkyAndGround(c, rx, ry, camera, world, time) {
    const az = Math.atan2(ry, rx);
    const starColumn = Math.floor(modCity(az, TAU_CITY) * 1000);
    for (let r = 0; r < this.rows; r++) {
      if (r + 0.5 <= this.horizon) {
        const skyRow = Math.floor(r - camera.pitch * this.rows);
        const star = hashCity(starColumn, skyRow, 73);
        if (star > 0.994) this.put(c, r, 1e6, star > 0.999 ? '+' : '.', 5, 0.32);
        continue;
      }
      const z = this.eye * this.focalY / (r + 0.5 - this.horizon);
      if (z > SETTINGS.maxDistance) continue;
      const wx = camera.x + rx * z, wy = camera.y + ry * z;
      if (world.idAt(wx, wy) < 0) continue;
      const xx = modCity(wx, 16), yy = modCity(wy, 16);
      const vertical = xx > 0.8 && xx < 5.2;
      const horizontal = yy > 0.8 && yy < 5.2;
      const n = hashCity(Math.floor(wx * 6), Math.floor(wy * 6), world.seed);
      let ch = '.', tint = 5, light = 0.16;
      if (!vertical && !horizontal) {
        ch = modCity(wx, 1) < 0.08 || modCity(wy, 1) < 0.08 ? '+' : ':';
        light = 0.24;
      } else {
        // World-anchored markings remain fixed as the camera moves.
        const dash = vertical && !horizontal && Math.abs(xx - 3) < 0.055 && wy % 3 < 1.8;
        const dashH = horizontal && !vertical && Math.abs(yy - 3) < 0.055 && wx % 3 < 1.8;
        if (dash || dashH) { ch = dash ? '|' : '-'; tint = 2; light = 0.65; }
        else if ((vertical && yy > 5.25 && yy < 5.9 && modCity(wx, 0.8) < 0.4) ||
                 (horizontal && xx > 5.25 && xx < 5.9 && modCity(wy, 0.8) < 0.4)) {
          ch = '='; tint = 6; light = 0.52;
        } else if (n > 0.71) {
          // Stylized wet-road glow, not physically traced reflections.
          const lane = vertical ? Math.floor(wy / 16) : Math.floor(wx / 16);
          tint = modCity(lane + Math.floor((vertical ? xx : yy) * 1.5), 5);
          ch = n > 0.94 ? '-' : ':';
          light = 0.20 + n * 0.24 + Math.sin(time * 0.4 + wy) * 0.02;
        }
      }
      this.put(c, r, z, ch, tint, this.fog(z, light));
    }
  }
  drawFacade(c, hit, b, time) {
    const z = hit.t;
    const top = this.horizon + (this.eye - b.h) * this.focalY / z;
    const bottom = this.horizon + this.eye * this.focalY / z;
    const r0 = Math.max(0, Math.ceil(top - 0.5));
    const r1 = Math.min(this.rows - 1, Math.floor(bottom - 0.5));
    const u = hit.u - (hit.side === 0 ? b.y : b.x);
    const span = hit.side === 0 ? b.d : b.w;
    const winX = modCity(u, 0.65);
    const edge = u < 0.10 || u > span - 0.10;
    for (let r = r0; r <= r1; r++) {
      const i = r * this.cols + c;
      if (z >= this.depth[i]) continue;
      const wz = this.eye + (this.horizon - r - 0.5) * z / this.focalY;
      const floor = Math.floor(wz / 1.05), winY = modCity(wz, 1.05);
      const n = hashCity(Math.floor(u / 0.65), floor, b.id * 13);
      let ch = ':', tint = 5, light = hit.side === 0 ? 0.26 : 0.18;
      if (edge) { ch = '|'; tint = b.tint; light = 0.78; }
      else if (b.h - wz < 0.12) { ch = '='; tint = b.tint; light = 0.85; }
      else if (winY < 0.09) { ch = '-'; tint = b.tint; light = 0.38; }
      else if (winX > 0.12 && winX < 0.53 && winY > 0.2 && winY < 0.83) {
        ch = '01H8#+'[Math.floor(n * 6)];
        tint = n > 0.8 ? 2 : b.tint;
        light = n > 0.22 ? 0.46 + n * 0.50 : 0.16;
      }
      // A narrow, vertically written neon sign anchored to each facade.
      const letter = Math.floor((Math.min(b.h - 0.3, 6.7) - wz) / 0.47);
      if (u > 0.27 && u < 0.68 && letter >= 0 && letter < b.sign.length) {
        ch = b.sign[letter]; tint = b.tint;
        light = 0.98 - Math.max(0, Math.sin(time * 1.1 + b.id) - 0.97) * 5;
      }
      if (wz < 0.9 && u > 0.95 && u < 2.3) {
        ch = wz > 0.70 ? '=' : (modCity(u, 0.4) < 0.06 ? '|' : '+');
        tint = b.tint; light = wz > 0.70 ? 0.95 : 0.47;
      }
      this.put(c, r, z, ch, tint, this.fog(z, light));
    }
  }
  drawActor(a, camera, time) {
    const p = this.project(camera, a.x, a.y);
    if (!p || p.depth > SETTINGS.maxDistance || p.depth < 0.16) return;
    let art, worldW, worldH;
    if (a.type === 'person') {
      const step = Math.sin(time * a.speed * 9 + a.phase) > 0;
      art = ['  O  ', ' /#\\ ', '  #  ', step ? ' / | ' : ' | \\ '];
      worldW = 0.40; worldH = 1.35;
    } else if (a.type === 'tree') {
      art = ['   ^   ', '  /#\\  ', ' /###\\ ', '/#*#*#\\', '  ||   ', '  ||   '];
      worldW = 1.65; worldH = a.h;
    } else if (a.type === 'lamp') {
      art = ['--@@--', '  ||  ', '  ||  ', '  ||  ', '  ||  ', ' _||_ '];
      worldW = 0.6; worldH = a.h;
    } else {
      const facing = a.horizontal ? Math.cos(camera.yaw) : Math.sin(camera.yaw);
      const frontal = Math.abs(facing) > 0.65;
      art = frontal ? ['  ____  ', ' /####\\ ', '|O====O|', ' 0    0 ']
        : ['  ____    ', ' /####\\__ ', 'O========O', ' 0      0 '];
      worldW = frontal ? 1.25 : 2.1; worldH = 0.90;
    }
    const w = worldW * this.focalPixels / (p.depth * this.cw);
    const h = worldH * this.focalY / p.depth;
    const left = p.c - w / 2, top = p.r - h;
    if (left > this.cols || left + w < 0 || top > this.rows || p.r < 0) return;
    const srcW = Math.max(...art.map(s => s.length));
    for (let r = Math.max(0, Math.ceil(top - 0.5)); r <= Math.min(this.rows - 1, Math.floor(p.r - 0.5)); r++) {
      const sy = clampCity(Math.floor((r + 0.5 - top) / h * art.length), 0, art.length - 1);
      for (let c = Math.max(0, Math.ceil(left - 0.5)); c <= Math.min(this.cols - 1, Math.floor(left + w - 0.5)); c++) {
        const sx = Math.floor((c + 0.5 - left) / w * srcW);
        const ch = art[sy][sx] || ' ';
        const light = ch === '@' || ch === 'O' ? 1 : a.type === 'tree' ? 0.7 : 0.9;
        const tint = ch === '@' ? 2 : a.type === 'car' && ch === 'O' ? 6 : a.tint;
        this.put(c, r, p.depth, ch, tint, this.fog(p.depth, light));
      }
    }
  }
  drawRain(time) {
    const count = Math.floor(this.cols * this.rows / 130);
    for (let i = 0; i < count; i++) {
      const speed = 8 + hashCity(i, 9) * 17;
      const c = Math.floor(modCity(hashCity(i, 1) * this.cols - time * 1.2, this.cols));
      const r = Math.floor(modCity(hashCity(i, 2) * this.rows + time * speed, this.rows));
      this.put(c, r, 0.02, '/', 0, 0.23 + hashCity(i, 3) * 0.2);
    }
  }
  paint(ctx) {
    ctx.fillStyle = '#040811'; ctx.fillRect(0, 0, this.w, this.h);
    const atlas = this.atlas.canvas;
    for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) {
      const i = r * this.cols + c, glyph = this.glyph[i];
      if (!glyph) continue;
      ctx.drawImage(atlas, glyph * this.aw, this.ink[i] * this.ah, this.aw, this.ah,
        c * this.cw - 1, r * this.ch - 1, this.aw, this.ah);
    }
  }
}

// ---------------------------- p5.js lifecycle ----------------------------
let cityWorld, cityScreen, cityCamera, cityCanvas, cityUI;
let cityTime = 0, cityPaused = false, cityRain = SETTINGS.rain, cityShowMap = false;
let cityFPS = 0, cityFrames = 0, cityHudTime = 0;
const cityKeys = new Set();
const cityTouch = {forward: 0, strafe: 0, active: new Map()};
function cityStartingPose() {
  // Start at an intersection, including after changing the number of blocks.
  const blocks = cityWorld.size / 16;
  return {x: Math.floor(blocks / 3) * 16 + 2.5,
    y: Math.floor(blocks / 2) * 16 + 3, yaw: -0.06, pitch: 0.05};
}
function resetCity(seed = SETTINGS.seed) {
  cityWorld = new CityWorld(seed);
  cityCamera = cityStartingPose();
  cityTime = 0;
}
function setup() {
  pixelDensity(1);
  cityCanvas = createCanvas(windowWidth, windowHeight);
  cityCanvas.elt.id = 'city-canvas';
  cityCanvas.elt.setAttribute('aria-label', 'Walkable ASCII city. WASD to move, arrow keys to turn, H for help.');
  cityCanvas.elt.tabIndex = 0;
  frameRate(SETTINGS.targetFPS);
  resetCity();
  cityScreen = new AsciiCityScreen(width, height);
  cityUI = createCityUI();
  installCityInput();
  // Small explicit diagnostic surface used by the included automated tests.
  window.cityDebug = {
    ready: true,
    snapshot: () => ({camera: {...cityCamera}, time: cityTime, frames: cityFrames,
      cols: cityScreen.cols, rows: cityScreen.rows, rain: cityRain, paused: cityPaused,
      buildings: cityWorld.buildings.length - 1, actors: cityWorld.actors.length,
      glyphs: cityScreen.glyph.reduce((n, x) => n + (x !== 0), 0), seed: cityWorld.seed}),
    reset: seed => resetCity(seed === undefined ? SETTINGS.seed : seed),
    setCamera: pose => Object.assign(cityCamera, pose),
    world: () => cityWorld,
    screen: () => cityScreen,
  };
}
function draw() {
  const dt = Math.min(Math.max(deltaTime / 1000, 0), 0.05);
  if (!cityPaused && !document.hidden) {
    updateCityPlayer(dt);
    cityWorld.update(dt);
    cityTime += dt;
  }
  cityScreen.render(cityWorld, cityCamera, cityTime, cityRain);
  cityScreen.paint(drawingContext);
  cityFrames++;
  cityFPS = cityFPS * 0.93 + (1000 / Math.max(deltaTime, 1)) * 0.07;
  cityHudTime += dt;
  if (cityHudTime > 0.2) { updateCityHUD(); cityHudTime = 0; }
}
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  if (cityScreen) cityScreen.resize(width, height);
}
function updateCityPlayer(dt) {
  let forward = Number(cityKeys.has('KeyW') || cityKeys.has('ArrowUp'))
    - Number(cityKeys.has('KeyS') || cityKeys.has('ArrowDown')) + cityTouch.forward;
  let strafe = Number(cityKeys.has('KeyD')) - Number(cityKeys.has('KeyA')) + cityTouch.strafe;
  const len = Math.hypot(forward, strafe);
  if (len > 1) { forward /= len; strafe /= len; }
  cityCamera.yaw += (Number(cityKeys.has('ArrowRight') || cityKeys.has('KeyE'))
    - Number(cityKeys.has('ArrowLeft') || cityKeys.has('KeyQ'))) * dt * 1.5;
  cityCamera.yaw = modCity(cityCamera.yaw, TAU_CITY);
  const speed = SETTINGS.walkSpeed * dt *
    (cityKeys.has('ShiftLeft') || cityKeys.has('ShiftRight') ? SETTINGS.runMultiplier : 1);
  const cs = Math.cos(cityCamera.yaw), sn = Math.sin(cityCamera.yaw);
  cityWorld.move(cityCamera, (cs * forward - sn * strafe) * speed,
    (sn * forward + cs * strafe) * speed);
}
function cityAction(action) {
  if (action === 'rain') cityRain = !cityRain;
  if (action === 'map') cityShowMap = !cityShowMap;
  if (action === 'pause') { cityPaused = !cityPaused; clearCityInput(); }
  if (action === 'reset') { resetCity((cityWorld.seed + 1) >>> 0); clearCityInput(); }
  if (action === 'home') { cityCamera = cityStartingPose(); }
  if (action === 'help') {
    const hidden = cityUI.help.hidden;
    cityUI.help.hidden = !hidden;
    cityPaused = hidden;
    clearCityInput();
  }
  if (action === 'quality') {
    SETTINGS.maxColumns = SETTINGS.maxColumns >= 188 ? 120 : SETTINGS.maxColumns === 120 ? 156 : 188;
    cityScreen.resize(width, height);
  }
  updateCityHUD();
}
function clearCityInput() {
  cityKeys.clear(); cityTouch.forward = 0; cityTouch.strafe = 0;
  cityTouch.active.clear();
  if (cityUI) cityUI.stick.style.transform = 'translate(0px,0px)';
}
function installCityInput() {
  const codes = new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown',
    'ArrowLeft','ArrowRight','ShiftLeft','ShiftRight','Space','KeyR','KeyM','KeyP','KeyH','KeyN','KeyV','Home','Escape']);
  window.addEventListener('keydown', e => {
    if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (!codes.has(e.code)) return;
    // Preserve browser/editor shortcuts such as Ctrl+R, Cmd+W, Cmd+P.
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    cityKeys.add(e.code);
    if (e.repeat) return;
    const actions = {KeyR:'rain',KeyM:'map',KeyP:'pause',Space:'pause',KeyH:'help',
      KeyN:'reset',KeyV:'quality',Home:'home'};
    if (actions[e.code]) cityAction(actions[e.code]);
    if (e.code === 'Escape') {
      if (document.pointerLockElement) document.exitPointerLock();
      if (!cityUI.help.hidden) cityAction('help');
    }
  });
  window.addEventListener('keyup', e => cityKeys.delete(e.code));
  window.addEventListener('blur', clearCityInput);
  document.addEventListener('visibilitychange', clearCityInput);
  const canvas = cityCanvas.elt;
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (cityPaused) return;
    e.preventDefault(); canvas.focus(); canvas.setPointerCapture(e.pointerId);
    const touch = e.pointerType !== 'mouse';
    const move = touch && e.clientX < width * 0.45;
    cityTouch.active.set(e.pointerId, {move, touch, x:e.clientX, y:e.clientY,
      lastX:e.clientX, lastY:e.clientY});
  });
  canvas.addEventListener('pointermove', e => {
    if (document.pointerLockElement === canvas) {
      if (!cityPaused) lookCity(e.movementX, e.movementY);
      return;
    }
    const p = cityTouch.active.get(e.pointerId);
    if (!p || cityPaused) return;
    if (p.move) {
      const dx = clampCity((e.clientX - p.x) / 54, -1, 1);
      const dy = clampCity((e.clientY - p.y) / 54, -1, 1);
      cityTouch.strafe = dx; cityTouch.forward = -dy;
      cityUI.stick.style.transform = `translate(${dx*25}px,${dy*25}px)`;
    } else lookCity(e.clientX - p.lastX, e.clientY - p.lastY);
    p.lastX = e.clientX; p.lastY = e.clientY;
  });
  const release = e => {
    if (cityTouch.active.get(e.pointerId)?.move) {
      cityTouch.forward = 0; cityTouch.strafe = 0;
      cityUI.stick.style.transform = 'translate(0px,0px)';
    }
    cityTouch.active.delete(e.pointerId);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('lostpointercapture', release);
  canvas.addEventListener('dblclick', () => {
    if (cityPaused || !canvas.requestPointerLock) return;
    try {
      const pending = canvas.requestPointerLock();
      if (pending?.catch) pending.catch(() => {}); // Drag-to-look is always available.
    } catch (_) { /* Embedded editors can forbid pointer lock. */ }
  });
}
function lookCity(dx, dy) {
  cityCamera.yaw = modCity(cityCamera.yaw + dx * 0.004, TAU_CITY);
  cityCamera.pitch = clampCity(cityCamera.pitch - dy * 0.0011, -0.28, 0.36);
}

// ----------------------- Minimal, responsive overlay ---------------------
function createCityUI() {
  const style = document.createElement('style');
  style.textContent = `
    html,body{margin:0;padding:0;overflow:hidden;background:#040811;color:#d4e9e9;font-family:Arial,sans-serif}
    #city-canvas{display:block;position:fixed;inset:0;touch-action:none;outline:none}
    #city-hud{position:fixed;inset:0;pointer-events:none;z-index:10}
    #city-hud *{box-sizing:border-box} #city-hud [hidden]{display:none!important}
    .city-head{position:absolute;top:0;left:0;right:0;display:flex;justify-content:space-between;gap:16px;
      padding:25px 30px 50px;background:linear-gradient(#040811ed,#04081199,transparent)}
    .city-eyebrow{font:10px monospace;letter-spacing:2px;color:#7ba1af;text-transform:uppercase}
    .city-brand{font-size:24px;font-weight:700;letter-spacing:4px;margin-top:9px;color:#e0f7ee}
    .city-brand span{color:#71d9c7;font-weight:400}.city-sub{font:10px monospace;color:#7793a5;margin-top:8px;letter-spacing:1.4px}
    .city-topright{text-align:right}.city-readout{font:11px monospace;color:#8cabb8;letter-spacing:1px;white-space:nowrap}
    .city-tools{display:flex;gap:7px;margin-top:13px;pointer-events:auto;justify-content:flex-end}
    .city-tools button,.city-close{font:10px monospace;letter-spacing:1px;color:#a1bec9;background:#071722ce;
      border:1px solid #28404b;border-radius:4px;padding:8px 10px;cursor:pointer;min-height:32px}
    .city-tools button:hover,.city-tools button[aria-pressed=true]{border-color:#6dcfc2;color:#adf2dd}
    .city-bottom{position:absolute;bottom:0;left:0;right:0;padding:35px 30px 23px;
      background:linear-gradient(transparent,#040811dd);display:flex;align-items:end;justify-content:space-between;gap:20px}
    .city-mode{font:10px monospace;color:#77d8b6;letter-spacing:2px}.city-coords{font:10px monospace;color:#75909f;margin-top:8px}
    .city-hint{font:10px monospace;color:#7d99a8;text-align:right;line-height:1.9}.city-hint b{color:#c3d9dd;font-weight:400}
    .city-map{position:absolute;right:30px;top:125px;border:1px solid #294754;background:#040b13df;padding:9px;pointer-events:none}
    .city-map-label{font:9px monospace;color:#83b7bb;letter-spacing:2px;margin-bottom:6px}
    .city-help{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:min(470px,90vw);
      padding:28px;background:#07131afa;border:1px solid #345660;border-radius:8px;box-shadow:0 18px 70px #000b;pointer-events:auto}
    .city-help h2{font-size:20px;letter-spacing:2px;margin:0 0 12px}.city-help p{font-size:13px;line-height:1.6;color:#a0bcc6}
    .city-help table{width:100%;font:12px monospace;border-collapse:collapse;margin:20px 0}
    .city-help td{padding:8px 0;border-bottom:1px solid #1e323c;color:#9fbbc4}.city-help td:first-child{color:#a4e5d3}
    .city-close{width:100%;padding:11px}.city-touch{display:none;position:absolute;bottom:max(67px,env(safe-area-inset-bottom));
      width:106px;height:106px;border:1px solid #668e9a50;border-radius:50%;background:#07131a35;align-items:center;justify-content:center}
    .city-touch-left{left:25px}.city-touch-right{right:25px}.city-stick{width:36px;height:36px;border:1px solid #79baa970;
      border-radius:50%;background:#52798a22}.city-touch-label{position:absolute;bottom:-20px;font:9px monospace;color:#73909c;letter-spacing:2px}
    @media(pointer:coarse){.city-touch{display:flex}.city-hint{display:none}.city-tools button{min-height:38px;min-width:38px}}
    @media(max-width:650px){.city-head{padding:18px 18px 35px}.city-brand{font-size:18px;letter-spacing:2px}
      .city-eyebrow{font-size:8px;letter-spacing:1px}.city-sub{display:none}.city-readout{font-size:9px;letter-spacing:0}
      .city-tools{gap:4px}.city-tools button{font-size:9px;padding:7px 8px}.city-bottom{padding:30px 18px 18px}
      .city-hint{font-size:8px}.city-map{right:18px;top:120px}.city-mode{font-size:9px}}
    @media(max-height:480px){.city-head{padding-top:12px}.city-sub{display:none}.city-touch{width:76px;height:76px;bottom:60px}.city-help{max-height:90vh;overflow:auto}}
  `;
  document.head.appendChild(style);
  const root = document.createElement('div'); root.id = 'city-hud';
  root.innerHTML = `
    <div class="city-head"><div><div class="city-eyebrow">P5.JS / SOFTWARE RAYCASTER</div>
      <div class="city-brand">NEON<span> / </span>DISTRICT</div><div class="city-sub">A WALK THROUGH A WORLD MADE OF CHARACTERS</div></div>
      <div class="city-topright"><div class="city-readout" id="city-readout"></div><div class="city-tools">
        <button data-action="rain" title="Toggle rain (R)" aria-label="Toggle rain">RAIN</button>
        <button data-action="map" title="Toggle map (M)" aria-label="Toggle map">MAP</button>
        <button data-action="help" title="Help (H)" aria-label="Show controls">?</button></div></div></div>
    <div class="city-map" hidden><div class="city-map-label">SECTOR MAP / LIVE</div><canvas width="160" height="160"></canvas></div>
    <div class="city-bottom"><div><div class="city-mode" id="city-mode">[ LIVE ] WALK MODE</div><div class="city-coords" id="city-coords"></div></div>
      <div class="city-hint"><b>WASD</b> MOVE &nbsp; <b>DRAG / ARROWS</b> LOOK &nbsp; <b>SHIFT</b> RUN<br>
      <b>V</b> DETAIL &nbsp; <b>N</b> NEW CITY &nbsp; <b>P</b> PAUSE &nbsp; <b>H</b> HELP</div></div>
    <div class="city-touch city-touch-left"><div class="city-stick"></div><span class="city-touch-label">MOVE</span></div>
    <div class="city-touch city-touch-right"><span style="color:#7c9aa899;font:19px monospace">+</span><span class="city-touch-label">LOOK</span></div>
    <div class="city-help" hidden role="dialog" aria-modal="true" aria-label="Controls">
      <div class="city-eyebrow">EXPLORER'S FIELD NOTES</div><h2 style="margin-top:10px">Welcome to the district.</h2>
      <p>Everything in the scene is drawn with ASCII characters. Walk the avenues, find the alleys, and follow the traffic.</p>
      <table><tr><td>W A S D</td><td>Walk / strafe</td></tr><tr><td>Arrows / Q E</td><td>Walk / turn</td></tr>
      <tr><td>Mouse drag</td><td>Look around</td></tr><tr><td>Double-click / Esc</td><td>Mouse lock / release</td></tr>
      <tr><td>Shift</td><td>Run</td></tr><tr><td>R / M / V</td><td>Rain / map / detail</td></tr>
      <tr><td>N / Home</td><td>New city / return to start</td></tr><tr><td>P / Space</td><td>Pause / resume</td></tr></table>
      <p>Touch: drag the left side to move; drag the right side to look. Buildings are solid. Traffic and pedestrians are decorative, not obstacles.</p>
      <button class="city-close" data-action="help">BACK TO THE STREETS</button></div>`;
  document.body.appendChild(root);
  root.querySelectorAll('[data-action]').forEach(el => el.addEventListener('click', () => cityAction(el.dataset.action)));
  return {root, readout: root.querySelector('#city-readout'), mode: root.querySelector('#city-mode'),
    coords: root.querySelector('#city-coords'), help: root.querySelector('.city-help'),
    map: root.querySelector('.city-map'), mapCanvas: root.querySelector('.city-map canvas'),
    stick: root.querySelector('.city-stick')};
}
function updateCityHUD() {
  if (!cityUI) return;
  cityUI.readout.textContent = `${cityScreen.cols} x ${cityScreen.rows} ASCII / ${Math.round(cityFPS)} FPS`;
  cityUI.mode.textContent = cityPaused ? '[ PAUSED ] CITY ON HOLD' : '[ LIVE ] WALK MODE';
  cityUI.coords.textContent = `SECTOR ${Math.floor(cityCamera.x / 16).toString().padStart(2,'0')}.${Math.floor(cityCamera.y / 16).toString().padStart(2,'0')}  /  SEED ${cityWorld.seed}`;
  cityUI.root.querySelector('[data-action=rain]').setAttribute('aria-pressed', String(cityRain));
  cityUI.root.querySelector('[data-action=map]').setAttribute('aria-pressed', String(cityShowMap));
  cityUI.map.hidden = !cityShowMap;
  if (cityShowMap) drawCityMap();
}
function drawCityMap() {
  const ctx = cityUI.mapCanvas.getContext('2d'), scale = 160 / cityWorld.size;
  ctx.fillStyle = '#071019'; ctx.fillRect(0, 0, 160, 160);
  for (const b of cityWorld.buildings.slice(1)) {
    ctx.fillStyle = `rgb(${NEON[b.tint].map(n => Math.round(n * 0.42)).join(',')})`;
    ctx.fillRect(b.x * scale, b.y * scale, b.w * scale, b.d * scale);
  }
  ctx.fillStyle = '#d9aa74';
  for (const a of cityWorld.actors) if (a.type === 'car') ctx.fillRect(a.x * scale, a.y * scale, 1.8, 1.8);
  const x = cityCamera.x * scale, y = cityCamera.y * scale;
  ctx.strokeStyle = '#9dfce0'; ctx.lineWidth = 1.3;
  ctx.beginPath(); ctx.moveTo(x, y);
  ctx.lineTo(x + Math.cos(cityCamera.yaw) * 10, y + Math.sin(cityCamera.yaw) * 10); ctx.stroke();
  ctx.fillStyle = '#d5fff2'; ctx.beginPath(); ctx.arc(x, y, 2.5, 0, TAU_CITY); ctx.fill();
}

// Export the pure components for Node tests. Not used in a browser or p5 editor.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {CityWorld, AsciiCityScreen, castCityRay, SETTINGS, hashCity, rngCity};
}
