// Target rush 3D range: spawn points and timings, shared by the game logic and the three.js renderer.
// World units are metres. The player stands at the origin looking down −z; every scene and model is original.

export type V3 = readonly [number, number, number];
/** rise: pops up from behind cover · slide: steps out sideways · run: crosses the plaza. a = hidden, b = in sight. */
export type SpawnKind = "rise" | "slide" | "run";
export type Spawn3 = { kind: SpawnKind; a: V3; b: V3 };

export const SPAWNS: Spawn3[] = [
  { kind: "rise", a: [-4.1, 1.5, -26.2], b: [-4.1, 3.0, -26.2] }, // back building, left window
  { kind: "rise", a: [4.1, 1.5, -26.2], b: [4.1, 3.0, -26.2] }, // back building, right window
  { kind: "slide", a: [1.9, 0, -26.3], b: [0.2, 0, -26.3] }, // back doorway
  { kind: "run", a: [-12, 0, -17], b: [12, 0, -17] }, // runner crossing the plaza
  { kind: "slide", a: [-8.3, 0, -17.5], b: [-7.45, 0, -15.0] }, // left building door
  { kind: "rise", a: [4.6, -0.6, -13.8], b: [4.6, 1.2, -13.8] }, // behind the big crate
  { kind: "rise", a: [7.2, -1.0, -10.6], b: [7.2, 0.25, -10.6] }, // behind the small crate
  { kind: "slide", a: [-3.9, 0, -7.6], b: [-1.7, 0, -7.2] }, // near crate stack
  { kind: "slide", a: [4.3, 0, -8.2], b: [2.3, 0, -7.6] }, // stone pillar
  { kind: "rise", a: [0.3, -1.3, -4.6], b: [0.3, 0, -4.6] }, // behind the sandbags
  { kind: "rise", a: [9.8, 3.1, -15], b: [9.8, 5.0, -15] } // right rooftop, behind the parapet
];

export const ENTER_MS = 220;
export const FALL_MS = 650;
export const RUN_MS = 3400;

export type Bot = { id: number; spawn: number; born: number; life: number; hp: number; gold: boolean; dead: number | null; fall: number; nextShot: number; flash: number; tag: number };

const ease = (k: number) => 1 - (1 - k) * (1 - k);
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));

/** Where a bot stands at time t (a frozen pose once it is down). */
export function botPosition(b: Bot, t: number): [number, number, number] {
  const sp = SPAWNS[b.spawn];
  const at = b.dead ?? t;
  let k: number;
  if (sp.kind === "run") k = clamp01((at - b.born) / b.life);
  else {
    const enter = clamp01((at - b.born) / ENTER_MS);
    const exit = at > b.born + b.life ? 1 - clamp01((at - b.born - b.life) / ENTER_MS) : 1;
    k = ease(Math.min(enter, exit));
  }
  return [sp.a[0] + (sp.b[0] - sp.a[0]) * k, sp.a[1] + (sp.b[1] - sp.a[1]) * k, sp.a[2] + (sp.b[2] - sp.a[2]) * k];
}
