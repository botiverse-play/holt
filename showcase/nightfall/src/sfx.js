// Procedural sound effects: every buffer is synthesised at runtime with @holtjs/stage/audio (no audio files).
import {
  renderFoley, renderFoleyVariants, createVariantPicker, renderVoices, hz, spatialMix,
} from '@holtjs/stage/audio';

export class Sfx {
  constructor() {
    this.ac = null;
    this.sr = 44100;
    this.muted = false;
    this.volume = 1; // the master level, 0..1
    this.buffers = new Map();
    this.pickers = new Map();
    this.lastPlayed = new Map();
    this.beds = new Map(); // looping sounds: name -> { src, gain }
  }

  /** Create / resume the AudioContext. Must run inside a user gesture the first time. */
  unlock() {
    if (this.ac) {
      if (this.ac.state === 'suspended') this.ac.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ac = new AC();
    this.sr = this.ac.sampleRate;
  }

  _store(key, pcm) {
    const buf = this.ac.createBuffer(1, pcm.length, this.sr);
    buf.getChannelData(0).set(pcm);
    this.buffers.set(key, buf);
  }

  /** `count` acoustic variations of a foley builder, picked without immediate repeats. */
  foley(name, builder, count = 4) {
    if (!this.ac) return;
    renderFoleyVariants(builder, count, this.sr).forEach((pcm, i) => this._store(`${name}#${i}`, pcm));
    this.pickers.set(name, createVariantPicker(count, 7));
  }

  /** A chiptune/chime voice stack, e.g. `voices([{ w: 'tri', f: hz('e5'), d: 0.09, vol: 0.24 }])`. */
  voices(name, specs) {
    if (!this.ac) return;
    this._store(name, renderVoices(specs, this.sr));
  }

  /**
   * Play a named sound. `dx, dy` are the listener-relative world offset in tiles (optional, for pan + distance).
   * `gapMs` rate-limits the same sound so crowds don't stack into noise.
   */
  play(name, { vol = 1, dx = 0, dy = 0, rate = 1, gapMs = 0 } = {}) {
    if (!this.ac || this.muted || this.ac.state !== 'running') return;
    const now = performance.now();
    if (gapMs > 0) {
      const last = this.lastPlayed.get(name) ?? -1e9;
      if (now - last < gapMs) return;
      this.lastPlayed.set(name, now);
    }
    let key = name;
    const picker = this.pickers.get(name);
    if (picker) key = `${name}#${picker.next()}`;
    const buf = this.buffers.get(key);
    if (!buf) return;
    const mix = spatialMix(dx, dy, 2, 14);
    if (!mix) return;
    const src = this.ac.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    const gain = this.ac.createGain();
    gain.gain.value = vol * mix.vol * this.volume;
    const pan = this.ac.createStereoPanner ? this.ac.createStereoPanner() : null;
    if (pan) {
      pan.pan.value = mix.pan;
      src.connect(gain).connect(pan).connect(this.ac.destination);
    } else {
      src.connect(gain).connect(this.ac.destination);
    }
    src.start();
  }

  /** A looping bed such as rain. Call it again only when the level changes; 0 silences it. */
  bed(name, vol) {
    if (!this.ac || this.ac.state !== 'running') return;
    let b = this.beds.get(name);
    if (!b) {
      const buf = this.buffers.get(name);
      if (!buf) return;
      const src = this.ac.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const gain = this.ac.createGain();
      gain.gain.value = 0;
      src.connect(gain).connect(this.ac.destination);
      src.start();
      b = { src, gain };
      this.beds.set(name, b);
    }
    b.gain.gain.setTargetAtTime(this.muted ? 0 : vol * this.volume, this.ac.currentTime, 0.5);
  }

  /** Rendered sample length in seconds (for syncing visuals). */
  duration(name) {
    const buf = this.buffers.get(name);
    return buf ? buf.duration : 0;
  }
}

export { renderFoley, renderVoices, hz };
