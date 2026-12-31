// All time-critical events run on the audio clock. The animation loop supplies
// listener position and distance travelled, never the musical tempo.
const hz = n => 440 * 2 ** ((n - 69) / 12);
const random = (a, b) => a + Math.random() * (b - a);
const eighth = 30 / 84;
const chords = [
  // Bass note and close upper voices. Common notes carry across bar lines.
  [37, 52, 56, 59, 63], [33, 52, 56, 59, 61],
  [40, 51, 54, 56, 59], [35, 49, 54, 57, 63],
  [37, 52, 56, 59, 63], [33, 52, 56, 59, 61],
  [30, 52, 56, 57, 61], [35, 51, 54, 59, 61]
];
const phrases = [
  [3, 0, 0, 2, 0, 0, 1, 0],
  [0, 0, 4, 0, 0, 3, 0, 0],
  [2, 0, 0, 0, 3, 0, 0, 4],
  [0, 2, 0, 1, 0, 0, 0, 0]
];

export class Ambience {
  constructor() {
    this.enabled = false;
    this.playing = false;
    this.music = true;
    this.paused = false;
    this.rain = true;
    this.yaw = this.distance = this.step = this.revision = 0;
    this.side = 1;
    this.onVisibility = () => this.sync();
    this.resume = () => {
      if (this.playing && this.ctx?.state !== 'running') {
        this.ctx?.resume().catch(() => {});
      }
    };
  }

  async enable() {
    const Context = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!Context) return false;
    const revision = ++this.revision;
    try {
      // Do all activation work in the originating gesture, including on iOS.
      const ac = this.ctx ??= new Context();
      const unlock = ac.createBufferSource();
      unlock.buffer = ac.createBuffer(1, 1, ac.sampleRate);
      unlock.connect(ac.destination);
      unlock.start();
      const pending = ac.resume();
      if (!this.master) this.build();
      await Promise.race([pending, new Promise(done => setTimeout(done, 1600))]);
      if (this.revision !== revision) return this.enabled;
      if (ac.state !== 'running') {
        this.disable();
        return false;
      }
      this.enabled = true;
      document.addEventListener('visibilitychange', this.onVisibility);
      document.addEventListener('pointerdown', this.resume, {passive: true});
      document.addEventListener('keydown', this.resume);
      this.sync();
      return true;
    } catch {
      if (revision === this.revision) this.disable();
      return false;
    }
  }

  disable() {
    ++this.revision;
    this.enabled = false;
    if (!this.ctx) return;
    document.removeEventListener('visibilitychange', this.onVisibility);
    document.removeEventListener('pointerdown', this.resume);
    document.removeEventListener('keydown', this.resume);
    this.sync();
  }

  setMusic(enabled) {
    this.music = !!enabled;
    if (this.score) this.score.gain.setTargetAtTime(this.music ? 0.8 : 0, this.ctx.currentTime, 0.13);
  }

  sync() {
    const ac = this.ctx;
    if (!ac) return;
    const active = this.enabled && !document.hidden && !this.paused;
    clearTimeout(this.sleep);
    if (this.playing !== active) {
      this.playing = active;
      clearInterval(this.timer);
      this.master?.gain.setTargetAtTime(active ? 0.88 : 0, ac.currentTime, active ? 0.1 : 0.032);
      if (active) {
        this.resume();
        this.nextBeat = Math.max(this.nextBeat || 0, ac.currentTime + 0.08);
        this.nextVehicle = ac.currentTime + random(1.4, 4);
        this.schedule();
        this.timer = setInterval(() => this.schedule(), 90);
      }
    }
    if (!this.enabled || document.hidden) {
      this.sleep = setTimeout(() => ac.suspend().catch(() => {}), 230);
    }
  }

  gain(output, level) {
    const amp = this.ctx.createGain();
    amp.gain.value = level;
    amp.connect(output);
    return amp;
  }

  filter(output, type, frequency, q = 0.6) {
    const node = this.ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    node.Q.value = q;
    node.connect(output);
    return node;
  }

  pan(output, value) {
    if (!this.ctx.createStereoPanner) return output;
    const node = this.ctx.createStereoPanner();
    node.pan.value = value;
    node.connect(output);
    return node;
  }

  build() {
    const ac = this.ctx;
    const limiter = ac.createDynamicsCompressor();
    limiter.threshold.value = -15;
    limiter.knee.value = 10;
    limiter.ratio.value = 5;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.25;
    limiter.connect(ac.destination);
    this.master = this.gain(this.filter(limiter, 'highpass', 36), 0);
    this.score = this.gain(this.master, this.music ? 0.8 : 0);
    this.pad = this.filter(this.score, 'lowpass', 1360);
    this.keys = this.gain(this.score, 1);
    this.wave = ac.createPeriodicWave(new Float32Array(7),
      new Float32Array([0, 1, 0.38, 0.22, 0.085, 0.05, 0.024]));
    // Two dark, offset echoes leave room for nearby movement in the centre.
    for (const side of [-1, 1]) {
      const delay = ac.createDelay(1.5);
      delay.delayTime.value = eighth * (side === -1 ? 1.5 : 2);
      this.keys.connect(delay);
      delay.connect(this.filter(this.gain(this.pan(this.score, side * 0.73), 0.28), 'lowpass', 1450));
    }

    const count = Math.floor(ac.sampleRate * 7.37);
    this.noise = ac.createBuffer(2, count, ac.sampleRate);
    const rain = ac.createBuffer(2, count, ac.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const src = this.noise.getChannelData(ch);
      const wet = rain.getChannelData(ch);
      let low = 0;
      for (let i = 0; i < count; i++) {
        const sample = src[i] = Math.random() * 2 - 1;
        low += (sample - low) * 0.16;
        wet[i] = low * 0.31 + sample * 0.023;
      }
      // Fine impacts on pavement with occasional louder drops on sheet metal.
      for (let i = 0; i < 3100; i++) {
        const start = Math.floor(Math.random() * (count - 500));
        const level = 0.016 + Math.random() ** 6 * 0.18;
        const length = Math.floor(random(80, 480));
        for (let j = 0; j < length; j++) {
          wet[start + j] += src[start + j] * level * (1 - j / length) ** 3;
        }
      }
    }
    this.weather = this.gain(this.master, this.rain ? 0.31 : 0);
    this.loop(rain, this.filter(this.weather, 'highpass', 210));
    this.loop(this.noise, this.filter(this.gain(this.master, 0.23), 'lowpass', 240));
  }

  loop(buffer, output) {
    const node = this.ctx.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.connect(output);
    node.start(0, random(0, buffer.duration));
  }

  // Transient nodes have finite lifetimes. Overlapping releases avoid clicks.
  event(output, when, level, attack, decay, pan = 0) {
    const amp = this.gain(pan ? this.pan(output, pan) : output, 0);
    amp.gain.setValueAtTime(0, when);
    amp.gain.linearRampToValueAtTime(level, when + attack);
    amp.gain.exponentialRampToValueAtTime(0.00002, when + attack + decay);
    return amp;
  }

  tone(output, t, type, start, level, attack, decay, pan = 0, end = start) {
    const osc = this.ctx.createOscillator();
    if (typeof type === 'string') osc.type = type;
    else osc.setPeriodicWave(type);
    osc.frequency.setValueAtTime(start, t);
    if (start !== end) osc.frequency.exponentialRampToValueAtTime(end, t + attack + decay * 0.4);
    osc.connect(this.event(output, t, level, attack, decay, pan));
    osc.start(t);
    osc.stop(t + attack + decay + 0.02);
  }

  burst(output, t, frequency, level, attack, decay, pan = 0) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    const band = this.filter(this.event(output, t, level, attack, decay, pan), 'bandpass', frequency, 0.85);
    src.connect(band);
    src.start(t, random(0, src.buffer.duration));
    src.stop(t + attack + decay + 0.01);
    return band;
  }

  vehicle(t) {
    const duration = random(3.6, 6.8);
    const side = this.pan(this.master, 0);
    const direction = random(0, 1) < 0.5 ? 1 : -1;
    const projection = direction * (Math.random() < 0.5 ? Math.cos(this.yaw) : Math.sin(this.yaw));
    const peak = t + duration * 0.48;
    if (side.pan) {
      side.pan.setValueAtTime(-0.82 * projection, t);
      side.pan.linearRampToValueAtTime(0.82 * projection, t + duration);
    }
    const band = this.burst(side, t, 215, random(0.068, 0.13), duration * 0.48, duration * 0.72);
    band.frequency.exponentialRampToValueAtTime(random(620, 1160), peak);
    band.frequency.exponentialRampToValueAtTime(180, t + duration);
    const hum = random(85, 140);
    this.tone(side, t, this.wave, hum, 0.028, duration * 0.46, duration * 0.62, 0, hum * 0.77);
  }

  beat(t) {
    const n = this.step++;
    const bar = Math.floor(n / 8);
    const part = n % 8;
    const chord = chords[bar % chords.length];
    if (part === 0) {
      // Hold each upper voice for a bar before releasing it under the next.
      for (let i = 1; i <= 4; i++) {
        const f = hz(chord[i]);
        const side = (i % 2 ? 1 : -1) * 0.54;
        for (let detune of [-1, 1]) {
          const osc = this.ctx.createOscillator();
          osc.setPeriodicWave(this.wave);
          osc.frequency.value = f + detune * 0.45;
          const amp = this.event(this.pad, t, 0.015, 0.62, 4, side * detune);
          amp.gain.cancelScheduledValues(t + 1);
          amp.gain.linearRampToValueAtTime(0.008, t + eighth * 7.5);
          amp.gain.exponentialRampToValueAtTime(0.00002, t + eighth * 11);
          osc.connect(amp);
          osc.start(t);
          osc.stop(t + eighth * 11 + 0.01);
        }
      }
    }
    if (part === 0 || part === 3 || part === 6) {
      const bass = hz(chord[0] + (part === 6 ? 12 : 0));
      this.tone(this.pad, t, this.wave, bass, part === 0 ? 0.084 : 0.056, 0.045, 2.15);
    }
    if (part === 0 || (part === 5 && bar % 2)) {
      this.tone(this.score, t, 'sine', 118, 0.105, 0.008, 0.42, 0, 50);
    }
    if (part === 4) {
      this.burst(this.score, t, 1750, 0.047, 0.006, 0.38, -0.11);
      this.tone(this.score, t, 'sine', 218, 0.028, 0.004, 0.14, 0, 155);
    }
    if (part % 2) this.burst(this.score, t + 0.014, 6700, 0.012, 0.003, part === 7 ? 0.22 : 0.095, 0.35);
    const voice = phrases[(bar + Math.floor(bar / 8)) % phrases.length][part];
    if (voice && bar % 8 !== 7) {
      const f = hz(chord[voice] + 12);
      const side = Math.sin(bar * 1.65) * 0.35;
      this.tone(this.keys, t, 'sine', f, 0.026, 0.024, 2.55, side);
      this.tone(this.keys, t, 'sine', f * 2.005, 0.006, 0.008, 0.62, side);
    }
  }

  schedule() {
    if (!this.playing || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    if (now >= this.nextVehicle) {
      this.vehicle(now + 0.025);
      this.nextVehicle = now + random(7.5, 15);
    }
    if (this.nextBeat < now) this.nextBeat = now + 0.025;
    while (this.nextBeat < now + 0.27) {
      if (this.music) this.beat(this.nextBeat);
      this.nextBeat += eighth;
    }
  }

  update(dt, {x, z, yaw, speed, rain, paused, time}) {
    if (!this.enabled) return;
    if (this.paused !== !!paused) {
      this.paused = !!paused;
      this.sync();
    }
    if (!this.playing) return;
    this.yaw = yaw;
    const now = this.ctx.currentTime;
    if (this.rain !== !!rain || !(this.nextWeather > now)) {
      this.rain = !!rain;
      const density = 0.32 + 0.044 * Math.sin(time * 0.21 + x * 0.14) * Math.cos(z * 0.18);
      this.weather.gain.setTargetAtTime(this.rain ? density : 0, now, 0.25);
      this.nextWeather = now + 0.32;
    }
    if (speed < 0.15) {
      this.distance = 0;
      return;
    }
    this.distance += speed * Math.min(dt, 0.14);
    const stride = 0.7 + speed * 0.17;
    if (this.distance >= stride) {
      this.distance %= stride;
      const pan = (this.side *= -1) * 0.17;
      const strength = random(0.84, 1.07) * Math.min(1.25, 0.55 + speed * 0.16);
      const t = now + 0.004;
      this.tone(this.master, t, 'sine', random(113, 140), 0.044 * strength, 0.009, 0.16, pan, 73);
      this.burst(this.master, t, random(320, 490), 0.23 * strength, 0.008, 0.2, pan);
      this.burst(this.master, t + 0.043, random(1100, 1800), 0.086 * strength, 0.015, 0.25, pan);
      if (this.rain) this.burst(this.master, t + 0.068, random(2900, 4100), 0.043 * strength, 0.018, 0.3, pan);
    }
  }
}
