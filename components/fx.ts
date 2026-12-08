"use client";

// Small synthesized sound effects (Web Audio, no audio files) and a DOM confetti burst.
// Sound can be muted from the top bar; the choice is stored in this browser.

const SOUND_KEY = "skinova-sound";
let ctx: AudioContext | null = null;
const listeners = new Set<(on: boolean) => void>();

export function soundEnabled() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(SOUND_KEY) !== "off";
}

export function setSoundEnabled(on: boolean) {
  window.localStorage.setItem(SOUND_KEY, on ? "on" : "off");
  listeners.forEach((l) => l(on));
}

export function onSoundChange(fn: (on: boolean) => void) {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
}

function audio() {
  if (!soundEnabled()) return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

function tone(freq: number, dur: number, { type = "sine", gain = 0.08, delay = 0, slide = 0 }: { type?: OscillatorType; gain?: number; delay?: number; slide?: number } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(a.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Short filtered noise burst (shots, mechanical clicks). */
function noise(dur: number, { gain = 0.12, freq = 1800, delay = 0 }: { gain?: number; freq?: number; delay?: number } = {}) {
  const a = audio();
  if (!a) return;
  const t = a.currentTime + delay;
  const len = Math.max(1, Math.floor(a.sampleRate * dur));
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 2;
  const src = a.createBufferSource();
  src.buffer = buf;
  const filter = a.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = freq;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(filter).connect(g).connect(a.destination);
  src.start(t);
}

export const sfx = {
  /** Range pistol shot. */
  shot: () => { noise(0.16, { gain: 0.22, freq: 2600 }); tone(150, 0.09, { type: "square", gain: 0.05, slide: -90 }); },
  hit: () => tone(1150, 0.05, { type: "square", gain: 0.03 }),
  headshot: () => { tone(1500, 0.05, { type: "square", gain: 0.04 }); tone(2300, 0.09, { type: "triangle", gain: 0.045, delay: 0.04 }); },
  empty: () => tone(950, 0.025, { type: "square", gain: 0.03 }),
  reload: () => { noise(0.05, { gain: 0.09, freq: 3200 }); noise(0.07, { gain: 0.12, freq: 2400, delay: 0.6 }); tone(520, 0.04, { type: "square", gain: 0.03, delay: 0.85 }); },
  tick: () => tone(1800, 0.03, { type: "square", gain: 0.025 }),
  click: () => tone(600, 0.05, { type: "triangle", gain: 0.05 }),
  coin: () => { tone(1320, 0.08, { type: "triangle", gain: 0.06 }); tone(1760, 0.12, { type: "triangle", gain: 0.05, delay: 0.07 }); },
  lose: () => tone(320, 0.35, { type: "sawtooth", gain: 0.04, slide: -180 }),
  /** Reveal sound that gets richer with rarity (0 Mil-Spec … 4 Gold). */
  reveal: (rank: number) => {
    const base = [440, 523, 659, 784, 880][rank] ?? 440;
    tone(base, 0.18, { type: "triangle", gain: 0.07 });
    if (rank >= 1) tone(base * 1.25, 0.22, { type: "triangle", gain: 0.06, delay: 0.08 });
    if (rank >= 2) tone(base * 1.5, 0.3, { type: "triangle", gain: 0.06, delay: 0.16 });
    if (rank >= 4) [0, 1, 2, 3].forEach((n) => tone(base * 2 * (1 + n * 0.25), 0.4, { type: "sine", gain: 0.05, delay: 0.3 + n * 0.09 }));
  },
  /** Rising hum while the exclusive card charges up. */
  charge: () => tone(180, 1.2, { type: "sawtooth", gain: 0.025, slide: 520 }),
  /** Deep hit + shimmer when the exclusive item is revealed. */
  boom: () => { tone(90, 0.5, { type: "sine", gain: 0.12, slide: -50 }); [1320, 1760, 2093, 2637].forEach((fq, n) => tone(fq, 0.5, { type: "sine", gain: 0.035, delay: 0.05 + n * 0.06 })); },
  win: () => [523, 659, 784, 1046].forEach((f, n) => tone(f, 0.25, { type: "triangle", gain: 0.06, delay: n * 0.09 }))
};

/** Short confetti burst. Skipped when the user prefers reduced motion. */
export function confetti(colors: string[] = ["#ffa31a", "#f6d477", "#ffffff"], count = 90) {
  if (typeof window === "undefined" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = "position:fixed;inset:0;pointer-events:none;z-index:80;overflow:hidden";
  for (let i = 0; i < count; i++) {
    const p = document.createElement("i");
    const size = 5 + Math.random() * 6;
    p.style.cssText = `position:absolute;top:0;left:${Math.random() * 100}%;width:${size}px;height:${size * 0.45}px;background:${colors[i % colors.length]};border-radius:1px;` +
      `--dx:${(Math.random() - 0.5) * 240}px;--rot:${Math.random() * 900 - 450}deg;animation:confetti-fall ${1.6 + Math.random() * 1.6}s cubic-bezier(.2,.6,.4,1) ${Math.random() * 0.25}s forwards`;
    layer.appendChild(p);
  }
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), 3800);
}
