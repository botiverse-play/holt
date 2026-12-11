// The page's loudspeaker: plays the sounds of src/sounds.js as the original plays its own — a sound not oftener
// than every 100 ms (SoundHolder.i), the music at a fifth of full volume, the next piece fading in over the one
// before for four seconds (Sounds.o) — and the country's own: by day, by night, under attack (Environment.c).
//
// A browser lets a page make a sound only after its user has touched it, so nothing is heard until then.
import { MUSIC, MUSIC_RATE, RECIPES, SAMPLE_RATE, render, renderSound } from './sounds.js';

const GAP = 100; // milliseconds between two of the same sound
const MUSIC_VOLUME = 0.2;
const FADE = 4; // seconds
const KEY = 'tomb-defenders-remake.sound';

export class Loudspeaker {
  /** @param make  makes an AudioContext, or null where there is none · @param store  a Storage (or null) */
  constructor({ make, now = () => performance.now(), store = null }) {
    this.make = make;
    this.now = now;
    this.store = store;
    this.context = null;
    this.buffers = new Map(); // name -> AudioBuffer
    this.last = new Map(); // name -> when it was last played
    this.piece = null; // the music that is on: { name, source, gain }
    this.making = null; // the name of the piece that is being made
    this.wanted = null; // and the one that should be: { name, loop }
    this.played = new Map(); // name -> how often (the tools read this)
    this.sounds = true;
    this.music = true;
    try {
      const kept = JSON.parse(store?.getItem(KEY) ?? '{}');
      this.sounds = kept.sounds !== false;
      this.music = kept.music !== false;
    } catch {
      // whatever is there is not this page's
    }
  }

  /** The user touched the page: sounds may be made from now on. */
  unlock() {
    if (!this.context) this.context = this.make();
    if (this.context?.state === 'suspended' && !this.asleep) this.context.resume();
    this.tune();
  }

  /** The page went out of sight, or came back. */
  sleep(asleep) {
    this.asleep = asleep;
    if (!this.context) return;
    if (asleep) this.context.suspend();
    else this.context.resume();
  }

  toggle(what) {
    this[what] = !this[what];
    try {
      this.store?.setItem(KEY, JSON.stringify({ sounds: this.sounds, music: this.music }));
    } catch {
      // a browser that keeps nothing: it lasts until the page is closed
    }
    this.tune();
  }

  buffer(name) {
    return this.buffers.get(name) ?? this.keep(name, renderSound(name), SAMPLE_RATE);
  }

  keep(name, samples, rate) {
    const buffer = this.context.createBuffer(1, samples.length, rate);
    buffer.copyToChannel(samples, 0);
    this.buffers.set(name, buffer);
    return buffer;
  }

  /** A piece of music takes a quarter of a second to make: a few milliseconds of it at a time, between frames. */
  async compose(name) {
    this.making = name;
    const steps = render(name, MUSIC_RATE);
    for (;;) {
      const until = this.now() + 5;
      let step;
      do step = steps.next();
      while (!step.done && this.now() < until);
      if (step.done) {
        this.keep(name, step.value, MUSIC_RATE);
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 8));
    }
    this.making = null;
    this.tune();
  }

  start(buffer, volume, loop = false) {
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gain = this.context.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(this.context.destination);
    source.start();
    return { source, gain };
  }

  /** Plays a sound at `volume` (0..1). */
  play(name, volume = 1) {
    if (!this.sounds || !RECIPES[name] || !(volume > 0)) return false;
    const now = this.now();
    if (now - (this.last.get(name) ?? -Infinity) <= GAP) return false;
    this.last.set(name, now);
    this.played.set(name, (this.played.get(name) ?? 0) + 1);
    if (this.context?.state !== 'running') return false;
    this.start(this.buffer(name), Math.min(1, volume));
    return true;
  }

  /** The piece of music that should be on (null: none). */
  listen(name, loop = true) {
    if ((this.wanted?.name ?? null) === name) return;
    this.wanted = name && MUSIC[name] ? { name, loop } : null;
    this.tune();
  }

  /** Brings the music that is on to the one that should be. */
  tune() {
    if (!this.context) return;
    const want = this.music ? this.wanted : null;
    if (this.piece?.name === want?.name) return;
    if (want && !this.buffers.has(want.name)) {
      if (!this.making) this.compose(want.name); // and tune() again when it is made
      return;
    }
    const t = this.context.currentTime;
    if (this.piece) {
      const { gain, source } = this.piece;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setValueAtTime(gain.gain.value, t);
      gain.gain.linearRampToValueAtTime(0, t + FADE);
      source.stop(t + FADE);
    }
    this.piece = null;
    if (!want) return;
    const { source, gain } = this.start(this.buffer(want.name), 0, want.loop);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(MUSIC_VOLUME, t + FADE);
    this.piece = { name: want.name, source, gain };
  }
}

/** The buttons of the page that turn the music and the sounds on and off (GameSettings' two switches). */
export const soundButtons = (speaker) =>
  [['music', '音乐'], ['sounds', '音效']].map(([what, name]) => `<button class="quiet${speaker[what] ? '' : ' off'}" data-kind="sound" data-what="${what}">${name}：${speaker[what] ? '开' : '关'}</button>`).join('');

/** How loud something at `d` cells from the listener is (Effect.a): nothing from nine cells on. */
export const loudness = (d, volume = 1) => Math.min(1, volume * (1 - (d * d) / 81));

/** What the country is: under attack while a wave is on, else night before 4:48 and from 18:00 (Environment.c). */
export function seasonOf(sim) {
  if (sim.state.waveActive) return 'Wave';
  const h = ((sim.config.startTime + sim.state.total) % 1440) / 360;
  return h < 0.8 || h >= 3 ? 'Night' : 'Day';
}

/** The country's own sounds and music: the `environment` lists of game.dl for what it is (AmbientEmitter). */
export class Country {
  constructor(environment, speaker, random = Math.random) {
    this.speaker = speaker;
    this.random = random;
    this.lists = new Map();
    for (const fx of environment?.[0]?.children ?? []) {
      const emissions = (fx.children ?? []).map((c) => {
        const [least, most] = String(c.rate ?? 1).split(/\s+/).map(Number);
        return { music: c.music ?? null, loop: c.loop === true, sounds: String(c.sounds ?? '').split(/\s+/).filter(Boolean), least, most: most ?? least };
      });
      this.lists.set(fx.on, emissions);
    }
    this.season = null;
    this.left = [];
  }

  wait(e) {
    return e.least + this.random() * (e.most - e.least);
  }

  update(dt, sim) {
    const season = seasonOf(sim);
    const list = this.lists.get(season) ?? [];
    if (season !== this.season) {
      this.season = season;
      this.left = list.map((e) => this.wait(e));
      const piece = list.find((e) => e.music);
      this.speaker.listen(piece?.music ?? null, piece?.loop ?? false);
    }
    list.forEach((e, i) => {
      this.left[i] -= dt;
      if (this.left[i] > 0) return;
      this.left[i] = this.wait(e);
      if (e.sounds.length) this.speaker.play(e.sounds[Math.floor(this.random() * e.sounds.length)]);
    });
  }
}
