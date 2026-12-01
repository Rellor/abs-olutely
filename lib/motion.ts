// Tiny stick-figure animations. Each exercise is a few poses; the figure moves between them in a loop.
// Angles are in degrees. Limbs: 0 = hanging straight down, 90 = pointing forward, 180 = straight up.
// Torso: 0 = upright, 90 = leaning forward flat, -90 = lying on the back.
// Keys: t torso, h head tilt, a/e near arm + elbow bend, A/E far arm, l/k near leg + knee bend, L/K far leg, j jump height.

export type Pose = { t?: number; h?: number; a?: number; e?: number; A?: number; E?: number; l?: number; k?: number; L?: number; K?: number; j?: number };
export type Prop = "db" | "band-h" | "band-f" | "band-k" | "band-l" | "band-a" | "towel-a";
export type Joint = "handN" | "footN" | "footF";
export type Env =
  | { k: "mat" }
  | { k: "chair" | "step" | "bench"; at: Joint; f?: number }
  | { k: "wall"; at?: Joint; x?: number; f?: number }
  | { k: "door"; w: number };
export interface Motion {
  /** "f" = seen from the front, otherwise from the side */
  v?: "f";
  frames: Pose[];
  prop?: Prop;
  /** where an anchored band or towel is fixed (door, post) */
  anchor?: [number, number];
  /** things in the room: mat, chair, step, wall ... */
  env?: Env[];
  /** seconds for one full loop */
  s?: number;
  /** stand the figure on its hip instead of its lowest point (sitting, lying) */
  hip?: boolean;
}

const BASE: Required<Omit<Pose, "j">> & { j: number } = { t: 0, h: 0, a: 4, e: 8, A: -4, E: 8, l: 0, k: 0, L: 0, K: 0, j: 0 };

const rad = (d: number) => (d * Math.PI) / 180;
const dir = (deg: number, len: number): [number, number] => [Math.sin(rad(deg)) * len, Math.cos(rad(deg)) * len];

type Pt = [number, number];
export interface Frame {
  torso: [Pt, Pt];
  head: Pt;
  armN: [Pt, Pt, Pt];
  armF: [Pt, Pt, Pt];
  legN: [Pt, Pt, Pt, Pt];
  legF: [Pt, Pt, Pt, Pt];
}

const add = (p: Pt, v: Pt): Pt => [p[0] + v[0], p[1] + v[1]];

export function solve(m: Motion, pose: Pose): Frame {
  const p = { ...BASE, ...pose };
  const front = m.v === "f";
  const hip: Pt = [100, 0];
  const up: Pt = [Math.sin(rad(p.t)) * 34, -Math.cos(rad(p.t)) * 34];
  const sh = add(hip, up);
  const head = add(sh, [Math.sin(rad(p.t + p.h)) * 14, -Math.cos(rad(p.t + p.h)) * 14]);
  const UA = 19, FA = 17, TH = 26, SH = 26;

  let armN: Frame["armN"], armF: Frame["armF"];
  let legN: [Pt, Pt, Pt], legF: [Pt, Pt, Pt];
  if (front) {
    const side: Pt = [Math.cos(rad(p.t)) * 9, Math.sin(rad(p.t)) * 9];
    const shR = add(sh, side), shL: Pt = [sh[0] - side[0], sh[1] - side[1]];
    const hR: Pt = [hip[0] + 6, hip[1]], hL: Pt = [hip[0] - 6, hip[1]];
    const mir = (v: Pt): Pt => [-v[0], v[1]];
    const eR = add(shR, dir(p.a, UA)), eL = add(shL, mir(dir(p.A, UA)));
    armN = [shR, eR, add(eR, dir(p.a + p.e, FA))];
    armF = [shL, eL, add(eL, mir(dir(p.A + p.E, FA)))];
    const kR = add(hR, dir(p.l, TH)), kL = add(hL, mir(dir(p.L, TH)));
    legN = [hR, kR, add(kR, dir(p.l - p.k, SH))];
    legF = [hL, kL, add(kL, mir(dir(p.L - p.K, SH)))];
  } else {
    const eN = add(sh, dir(p.a, UA)), eF = add(sh, dir(p.A, UA));
    armN = [sh, eN, add(eN, dir(p.a + p.e, FA))];
    armF = [sh, eF, add(eF, dir(p.A + p.E, FA))];
    const kN = add(hip, dir(p.l, TH)), kF = add(hip, dir(p.L, TH));
    legN = [hip, kN, add(kN, dir(p.l - p.k, SH))];
    legF = [hip, kF, add(kF, dir(p.L - p.K, SH))];
  }

  // stand on the floor (y = 118): lowest point, or the hip for sitting and lying
  const toe = (leg: [Pt, Pt, Pt], ang: number, sign: number): Pt => [leg[2][0] + Math.cos(rad(ang)) * 7 * sign, leg[2][1] - Math.sin(rad(ang)) * 7];
  const tN = toe(legN, p.l - p.k, 1), tF = toe(legF, p.L - p.K, front ? -1 : 1);
  const lN: [Pt, Pt, Pt, Pt] = [...legN, tN], lF: [Pt, Pt, Pt, Pt] = [...legF, tF];
  const all: Pt[] = [...armN, ...armF, ...lN, ...lF, head];
  const lowest = m.hip ? hip[1] + 4 : Math.max(...all.map((q) => q[1]));
  const dy = 118 - lowest - p.j;
  const mv = (q: Pt): Pt => [q[0], q[1] + dy];
  const mv3 = (a: [Pt, Pt, Pt]): [Pt, Pt, Pt] => [mv(a[0]), mv(a[1]), mv(a[2])];
  const mv4 = (a: [Pt, Pt, Pt, Pt]): [Pt, Pt, Pt, Pt] => [mv(a[0]), mv(a[1]), mv(a[2]), mv(a[3])];
  return { torso: [mv(hip), mv(sh)], head: mv(head), armN: mv3(armN), armF: mv3(armF), legN: mv4(lN), legF: mv4(lF) };
}

const f1 = (n: number) => Math.round(n * 10) / 10;
export const line = (pts: Pt[]) => pts.map((q, i) => `${i ? "L" : "M"}${f1(q[0])} ${f1(q[1])}`).join(" ");

export const jointOf = (f: Frame, j: Joint): Pt => (j === "handN" ? f.armN[2] : j === "footN" ? f.legN[2] : f.legF[2]);

export interface Shape { kind: "mat" | "chair" | "step" | "bench" | "wall" | "door"; x: number; y: number; w?: number }

export function shapesFor(m: Motion, frames: Frame[]): Shape[] {
  const out: Shape[] = [];
  const env: Env[] = [...(m.env ?? [])];
  if (m.hip && !env.some((e) => e.k === "mat")) env.push({ k: "mat" });
  for (const e of env) {
    if (e.k === "mat") out.push({ kind: "mat", x: 100, y: 118 });
    else if (e.k === "door") out.push({ kind: "door", x: 100, y: 10, w: e.w });
    else if (e.k === "wall") {
      const x = e.at ? jointOf(frames[Math.min(e.f ?? 0, frames.length - 1)], e.at)[0] + 4 : e.x ?? 150;
      out.push({ kind: "wall", x, y: 8 });
    } else {
      const j = jointOf(frames[Math.min(e.f ?? 0, frames.length - 1)], e.at);
      out.push({ kind: e.k, x: j[0], y: Math.min(j[1] + 3, 112) });
    }
  }
  return out;
}

export function toolsFor(id: string): string[] {
  const m = MOTIONS[id];
  if (!m) return [];
  const t: string[] = [];
  if (m.prop === "db") t.push("Dumbbells");
  if (m.prop?.startsWith("band")) t.push(m.prop === "band-a" ? "Resistance band (tied to a door or post)" : "Resistance band");
  if (m.prop === "towel-a") t.push("Towel (looped round a door handle)");
  for (const e of m.env ?? []) {
    if (e.k === "chair") t.push("Sturdy chair");
    if (e.k === "step") t.push("Step or bottom stair");
    if (e.k === "bench") t.push("Bench or sturdy chair");
    if (e.k === "wall") t.push("Wall");
    if (e.k === "door") t.push("Door frame");
  }
  return Array.from(new Set(t));
}

// ---------- pose building blocks ----------
const arms = (a: number, e = 0): Pose => ({ a, A: a, e, E: e });
const legs = (l: number, k = 0): Pose => ({ l, L: l, k, K: k });
const P = (...parts: Pose[]): Pose => Object.assign({}, ...parts);

const SQUAT: Pose = P({ t: 38 }, legs(92, 104), arms(90));
const STAND_UP: Pose = P(arms(90));
const LUNGE: Pose = { t: 0, l: 82, k: 82, L: -30, K: 95 };
const PLANK: Pose = P({ t: 64 }, legs(-64), arms(0));
const PLANK_LOW: Pose = P({ t: 74 }, legs(-74), { a: -70, e: 70, A: -70, E: 70 });
const FOREARM_PLANK: Pose = P({ t: 80 }, legs(-80), { a: 0, e: 90, A: 0, E: 90 });
const SIDE_PLANK: Pose = P({ t: 78 }, legs(-78), { a: 0, e: 0, A: 170, E: 0 });
const LYING: Pose = { t: -90, ...legs(122, 92), ...arms(0) };
const BRIDGE_UP: Pose = { t: -68, ...legs(112, 100), ...arms(0) };
const QUAD: Pose = P({ t: 90, h: -10 }, legs(0, 90), arms(0));
const SIT: Pose = { t: 8, ...legs(88), ...arms(40) };

const M = (frames: Pose[], extra: Partial<Motion> = {}): Motion => ({ frames, ...extra });

// ---------- all exercises ----------
export const MOTIONS: Record<string, Motion> = {
  // warm-up
  "jumping-jacks": M([P({ a: 10, A: 10, l: 6, L: 6 }), P({ a: 160, A: 160, l: 28, L: 28, j: 6 })], { v: "f", s: 1 }),
  "march-arm-swings": M([P({ l: 78, k: 86, a: -35, A: 55, e: 25, E: 55 }), P({ L: 78, K: 86, A: -35, a: 55, E: 25, e: 55 })], { s: 1.4 }),
  "arm-circles": M([P(arms(90)), P(arms(155)), P(arms(90)), P(arms(25))], { v: "f", s: 2 }),
  "shoulder-rolls": M([P(arms(2, 8)), P(arms(16, 30)), P(arms(2, 8))], { v: "f", s: 1.6 }),
  "torso-twists": M([P({ t: -14 }, arms(60, 90)), P({ t: 14 }, arms(60, 90))], { v: "f", s: 1.6 }),
  "hip-circles": M([P({ t: 8 }, arms(35, 100)), P({ t: 0 }, arms(35, 100)), P({ t: -8 }, arms(35, 100)), P({ t: 0 }, arms(35, 100))], { v: "f", s: 2 }),
  "leg-swings-front": M([P({ l: 62, a: 55, A: -35 }), P({ l: -30, a: -25, A: 50 })], { s: 1.4 }),
  "leg-swings-side": M([P({ l: 40, ...{ a: 60, A: 60 } }), P({ l: -18, a: 60, A: 60 })], { v: "f", s: 1.4 }),
  "squat-to-stand": M([SQUAT, P(arms(170))], { s: 2.2 }),
  "walking-lunge-reach": M([P(LUNGE, arms(170)), P(arms(170))], { s: 2.2 }),
  "worlds-greatest": M([P({ t: 42, l: 82, k: 82, L: -50, K: 0 }, arms(5)), P({ t: 42, l: 82, k: 82, L: -50, K: 0, a: 5, A: 175, E: 0, e: 0 })], { s: 2.4 }),
  inchworm: M([P({ t: 150 }, legs(0), arms(15)), PLANK], { s: 2.6 }),
  "cat-cow": M([P({ t: 74, h: 28 }, legs(0, 75), arms(0)), P({ t: 100, h: -30 }, legs(0, 75), arms(0))], { s: 2.6, env: [{ k: "mat" }] }),
  "glute-bridge-warm": M([LYING, BRIDGE_UP], { hip: true, s: 2 }),
  "band-pull-apart-warm": M([P(arms(90, 0)), P(arms(90, 0), { a: 90, A: 90, e: 0 })], { v: "f", prop: "band-h", s: 1.6 }),
  "ankle-rocks": M([P({ t: 18, l: 22, k: 10, L: 0 }), P({ t: 6, l: 5, k: 4, L: 0 })], { s: 1.6 }),
  "scap-pushups": M([PLANK, P(PLANK, { t: 66, a: 4 })], { s: 1.8, env: [{ k: "mat" }] }),
  "walking-spiderman": M([P({ t: 62, l: 80, k: 120, L: -62, K: 0 }, arms(0)), P({ t: 62, L: 80, K: 120, l: -62, k: 0 }, arms(0))], { s: 2 }),
  "wrist-circles": M([P(arms(75, 90)), P(arms(75, 40)), P(arms(75, 90))], { s: 1.6 }),
  "easy-jog": M([P({ l: 55, k: 90, a: -30, A: 50, e: 80, E: 80, j: 3 }), P({ L: 55, K: 90, A: -30, a: 50, E: 80, e: 80, j: 3 })], { s: 0.9 }),

  // dance warm-up
  "dw-step-touch": M([P({ l: 28, a: 40, A: 40 }), P({ l: 0, a: 40, A: 40 }), P({ L: 28, a: 40, A: 40 }), P({ a: 40, A: 40 })], { v: "f", s: 1.8 }),
  "dw-shoulder-iso": M([P({ a: 20, e: 20 }, { A: 6, E: 10 }), P({ A: 20, E: 20 }, { a: 6, e: 10 })], { v: "f", s: 1.4 }),
  "dw-hip-sways": M([P({ t: -7 }, arms(30, 60)), P({ t: 7 }, arms(30, 60))], { v: "f", s: 1.6 }),
  "dw-rib-iso": M([P({ t: -10, h: 6 }, arms(40, 70)), P({ t: 10, h: -6 }, arms(40, 70))], { v: "f", s: 1.6 }),
  "dw-body-roll": M([P({ t: 8, h: 14 }, arms(30, 20), legs(10, 20)), P({ t: -6, h: -8 }, arms(60, 10), legs(0, 0)), P({ t: 0 }, arms(30, 20), legs(10, 20))], { s: 2.4 }),
  "dw-heel-digs": M([P({ l: 30, a: 100, A: 40, e: 10, E: 10 }), P({ L: 30, A: 100, a: 40, e: 10, E: 10 })], { s: 1.6 }),
  "dw-bounce": M([P(legs(18, 30), arms(60, 80)), P(legs(0, 0), arms(70, 100))], { s: 0.8 }),
  "dw-toe-taps": M([P({ l: 30, a: 40, A: 40 }), P({ L: 30, a: 40, A: 40 })], { v: "f", s: 1.2 }),
  "dw-arm-waves": M([P(arms(40, 20)), P({ a: 100, e: 0, A: 70, E: 20 }), P(arms(150, 0))], { v: "f", s: 2 }),

  // dance
  grapevine: M([P({ l: 30, a: 70, A: 70 }), P({ a: 70, A: 70 }), P({ L: 30, a: 70, A: 70 }), P({ a: 70, A: 70 })], { v: "f", s: 2 }),
  "v-step": M([P({ l: 30, L: 30, a: 150, A: 150 }), P({ l: 4, L: 4, a: 30, A: 30 })], { v: "f", s: 1.4 }),
  "box-step": M([P({ l: 70, k: 20, a: 50, A: 50 }), P({ L: 25, a: 50, A: 50 }), P({ l: -35, L: 8, a: 50, A: 50 }), P({ a: 50, A: 50 })], { s: 2 }),
  mambo: M([P({ l: 70, k: 10, a: 50, A: 20 }), P({ t: 0, l: 0, a: 30 }), P({ L: -40, K: 20, A: 50, a: 20 }), P({ a: 30 })], { s: 1.8 }),
  chasse: M([P({ l: 30, j: 0, a: 50, A: 50 }), P({ l: 4, L: 4, j: 5, a: 50, A: 50 })], { v: "f", s: 1.2 }),
  "knee-repeater": M([P({ l: 85, k: 90, a: 70, A: 70, e: 90, E: 90 }), P({ a: 160, A: 160, e: 0, E: 0 })], { s: 1.2 }),
  "ham-curl-step": M([P({ l: 0, k: 100, a: 60, A: 30 }), P({ L: 0, K: 100, A: 60, a: 30 })], { s: 1.2 }),
  "salsa-basic": M([P({ l: 55, k: 5, a: 30, A: 30 }), P({}, arms(30)), P({ L: -35, K: 15, a: 30, A: 30 }), P({}, arms(30))], { s: 1.8 }),
  "body-roll": M([P({ t: 8, h: 14 }, arms(30, 20), legs(10, 20)), P({ t: -8, h: -8 }, arms(60, 10)), P({ t: 0 }, arms(30, 20), legs(10, 20))], { s: 2.4 }),
  "cross-punch-step": M([P({ l: 20, a: 95, A: 10, e: 0, E: 120 }), P({ L: 20, A: 95, a: 10, E: 0, e: 120 })], { s: 1.2 }),
  charleston: M([P({ l: 70, k: 15, A: 70, a: -20 }), P({ L: 0, K: 100, a: 70, A: -20 }), P({ L: 70, K: 15, a: 70, A: -20 }), P({ l: 0, k: 100, A: 70, a: -20 })], { s: 1.8 }),
  pony: M([P({ l: 70, k: 80, L: 0, a: 60, A: 60, e: 60, E: 60, j: 4 }), P({ L: 70, K: 80, l: 0, a: 60, A: 60, e: 60, E: 60, j: 4 })], { s: 1 }),
  "running-man": M([P({ t: 5, l: 75, k: 90, L: -25, a: -25, A: 55, e: 80, E: 80 }), P({ t: 5, L: 75, K: 90, l: -25, A: -25, a: 55, E: 80, e: 80 })], { s: 1.2 }),
  "squat-pulse-pumps": M([P({ t: 30 }, legs(70, 80), { a: 60, A: 60, e: 90, E: 90 }), P({ t: 36 }, legs(80, 90), { a: 20, A: 20, e: 90, E: 90 })], { s: 0.8 }),
  "shuffle-step": M([P({ l: 20, L: 0, a: 40, A: 40, e: 60, E: 60, j: 3 }), P({ l: 0, L: 20, a: 40, A: 40, e: 60, E: 60, j: 3 })], { v: "f", s: 1 }),
  "disco-point": M([P({ a: 160, A: 40, l: 4 }), P({ a: 40, A: 160, L: 4 })], { v: "f", s: 1.2 }),
  "l-step": M([P({ l: 70, k: 10, a: 50, A: 50 }), P({ l: 0, a: 50, A: 50 }), P({ L: 25, a: 50, A: 50 }), P({ a: 50, A: 50 })], { s: 2 }),
  "hiphop-bounce": M([P({ t: 10 }, legs(30, 45), { a: 40, e: 80, A: 40, E: 80 }), P({ t: 4 }, legs(8, 10), { a: 30, e: 80, A: 30, E: 80 })], { s: 0.8 }),
  starburst: M([P(legs(60, 100), { t: 30, a: 20, A: 20 }), P({ a: 160, A: 160, l: 25, L: 25, j: 14 })], { v: "f", s: 1.4 }),
  "side-lunge-sweep": M([P({ l: 4, L: 4, a: 10, A: 10 }), P({ l: 48, k: 48, L: 0, t: 0, a: 80, A: 80 })], { v: "f", s: 1.8 }),

  // cardio
  "high-knees": M([P({ l: 88, k: 92, a: -30, A: 60, e: 90, E: 90, j: 2 }), P({ L: 88, K: 92, A: -30, a: 60, E: 90, e: 90, j: 2 })], { s: 0.7 }),
  "butt-kicks": M([P({ l: -5, k: 120, a: 40, A: 10, e: 90, E: 90 }), P({ L: -5, K: 120, A: 40, a: 10, E: 90, e: 90 })], { s: 0.7 }),
  burpee: M([P({}), P({ t: 60 }, legs(70, 100), arms(0)), P(PLANK), P({ t: 60 }, legs(70, 100), arms(0)), P({ a: 170, A: 170, e: 0, E: 0, j: 10 })], { s: 2.6 }),
  "walkout-burpee": M([P({}), P({ t: 60 }, legs(70, 100), arms(0)), P(PLANK), P({ t: 60 }, legs(70, 100), arms(0))], { s: 2.4 }),
  "mountain-climbers": M([P(PLANK, { l: -64, L: 20, K: 100 }), P(PLANK, { L: -64, l: 20, k: 100 })], { s: 0.8 }),
  skaters: M([P({ t: 20, l: 25, k: 40, L: -50, K: 30, a: 60, A: -20, j: 6 }), P({ t: 20, L: 25, K: 40, l: -50, k: 30, A: 60, a: -20, j: 6 })], { v: "f", s: 1 }),
  "step-skaters": M([P({ t: 15, l: 25, k: 30, L: -35, K: 20, a: 40, A: -10 }), P({ t: 15, L: 25, K: 30, l: -35, k: 20, A: 40, a: -10 })], { v: "f", s: 1.4 }),
  "star-jumps": M([P(SQUAT, { a: 20, A: 20 }), P({ a: 165, A: 165, l: 28, L: 28, j: 16 })], { v: "f", s: 1 }),
  "squat-jumps": M([SQUAT, P({ a: 170, A: 170, e: 0, E: 0, j: 18 })], { s: 1.1 }),
  "step-jacks": M([P({ a: 10, A: 10 }), P({ a: 150, A: 150, l: 28 })], { v: "f", s: 1.4 }),
  "shadow-boxing": M([P({ t: 8, l: 25, L: -20, a: 95, e: 0, A: 40, E: 140 }), P({ t: 8, l: 25, L: -20, A: 95, E: 0, a: 40, e: 140 })], { s: 0.8 }),
  "fast-feet": M([P({ t: 20, l: 22, k: 40, L: -10, K: 10, a: 40, A: -20 }), P({ t: 20, L: 22, K: 40, l: -10, k: 10, A: 40, a: -20 })], { s: 0.5 }),
  "plank-jacks": M([P(PLANK), P(PLANK, { l: -52, L: -76 })], { s: 0.9 }),
  "lateral-shuffle": M([P({ t: 20, l: 28, L: 0, ...{ k: 40, K: 40 }, a: 40, A: 40 }), P({ t: 20, l: 6, L: 6, k: 60, K: 60, a: 40, A: 40 })], { v: "f", s: 1 }),
  "jump-rope": M([P({ a: 30, A: 30, e: 80, E: 80 }), P({ a: 30, A: 30, e: 80, E: 80, j: 8, l: 0, k: 30, L: 0, K: 30 })], { s: 0.6 }),
  "bear-crawl": M([P({ t: 80, l: 0, k: 90, L: 0, K: 100, a: 0, A: 20 }), P({ t: 80, l: 20, k: 100, L: 0, K: 90, a: 20, A: 0 })], { s: 1.2 }),
  "knee-drives": M([P({ l: 80, k: 100, a: 20, A: 150, e: 0, E: 0, t: -4 }), P({ L: 80, K: 100, A: 20, a: 150, e: 0, E: 0, t: -4 })], { s: 1 }),
  "tuck-jumps": M([P(legs(30, 40), { t: 20 }, arms(30)), P(legs(95, 120), { a: 70, A: 70, j: 22 })], { s: 1.1 }),
  "lunge-jumps": M([P(LUNGE, arms(10)), P({ l: -30, k: 95, L: 82, K: 82, j: 14 }, arms(10))], { s: 1.2 }),

  // bodyweight
  "push-up": M([PLANK, PLANK_LOW], { s: 2 }),
  "knee-push-up": M([P({ t: 53, l: -53, k: 37, L: -53, K: 37 }, arms(0)), P({ t: 67, l: -67, k: 23, L: -67, K: 23, a: -70, e: 70, A: -70, E: 70 })], { s: 2 }),
  "incline-push-up": M([P({ t: 35 }, legs(-35), arms(0)), P({ t: 46 }, legs(-46), { a: -70, e: 70, A: -70, E: 70 })], { s: 2, env: [{ k: "bench", at: "handN" }] }),
  "diamond-push-up": M([PLANK, PLANK_LOW], { s: 2 }),
  "pike-push-up": M([P({ t: 140 }, legs(-20), arms(12)), P({ t: 118 }, legs(-20), { a: -50, e: 60, A: -50, E: 60 })], { s: 2 }),
  "chair-dips": M([P({ t: -8 }, legs(60, 20), arms(-15, 0)), P({ t: -8 }, legs(60, 20), { a: -50, e: 70, A: -50, E: 70 })], { s: 2, env: [{ k: "chair", at: "handN" }] }),
  squat: M([P({}, arms(90)), SQUAT], { s: 2.2 }),
  "reverse-lunge": M([P({}), P(LUNGE)], { s: 2.2 }),
  "bulgarian-bw": M([P({ t: 15, l: 80, k: 85, L: -30, K: 130 }, arms(40)), P({ t: 15, l: 60, k: 60, L: -30, K: 130 }, arms(40))], { s: 2.4, env: [{ k: "bench", at: "footF" }] }),
  "glute-bridge": M([LYING, BRIDGE_UP], { hip: true, s: 2 }),
  "single-leg-bridge": M([P(LYING, { L: 118, K: 0 }), P(BRIDGE_UP, { L: 118, K: 0 })], { hip: true, s: 2.2 }),
  "wall-sit": M([P({ t: 0, a: 90, A: 90, e: 0, E: 0 }, legs(88, 90)), P({ t: 0, a: 80, A: 80, e: 0, E: 0 }, legs(90, 91))], { s: 3, env: [{ k: "wall", x: 87 }] }),
  plank: M([FOREARM_PLANK, P(FOREARM_PLANK, { t: 79 })], { s: 3, env: [{ k: "mat" }] }),
  "side-plank": M([SIDE_PLANK, P(SIDE_PLANK, { t: 76, A: 150 })], { v: "f", s: 3 }),
  "dead-bug": M([P({ t: -90 }, { l: 92, k: 92, L: 92, K: 92, a: 170, A: 170, e: 0, E: 0 }), P({ t: -90 }, { l: 92, k: 92, L: 150, K: 0, a: 170, A: 120, e: 0, E: 0 })], { hip: true, s: 2.2 }),
  "bird-dog": M([P({ t: 90, h: 0 }, legs(0, 90), arms(0)), P({ t: 90, l: 0, k: 90, L: -90, K: 0, a: 0, A: 170, E: 0, e: 0 })], { s: 2.6, env: [{ k: "mat" }] }),
  "bicycle-crunch": M([P({ t: -60, h: 20 }, { l: 120, k: 40, L: 160, K: 0, a: 150, e: 90, A: 150, E: 90 }), P({ t: -60, h: 20 }, { L: 120, K: 40, l: 160, k: 0, a: 150, e: 90, A: 150, E: 90 })], { hip: true, s: 1.4 }),
  superman: M([P({ t: -90 }, legs(-90, 0), arms(-170, 0)), P({ t: -100, h: 8 }, legs(-75, 0), arms(-165, 0))], { hip: true, s: 2 }),
  "calf-raise": M([P({}, arms(15)), P({ j: 6 }, arms(15))], { s: 1.6 }),
  "hollow-hold": M([P({ t: -75, h: 10 }, legs(110, 0), arms(-150, 0)), P({ t: -78, h: 10 }, legs(105, 0), arms(-155, 0))], { hip: true, s: 3 }),
  "step-up": M([P({ l: 20, L: 0 }, arms(10)), P({ l: 60, k: 20, L: 0, a: 20, A: 20 })], { s: 2, env: [{ k: "step", at: "footN", f: 1 }] }),
  "reverse-snow-angel": M([P({ t: -90 }, legs(-90, 0), arms(-175, 0)), P({ t: -100, h: 8 }, legs(-90, 0), arms(-30, 0))], { v: "f", hip: true, s: 2.4 }),
  "leg-raises": M([P({ t: -90 }, legs(95, 0), arms(0)), P({ t: -90 }, legs(165, 0), arms(0))], { hip: true, s: 2.2 }),
  "sumo-squat": M([P({}, arms(10)), P({ l: 42, L: 42, k: 42, K: 42, t: 0, a: 40, A: 40 })], { v: "f", s: 2.2 }),
  "curtsy-lunge": M([P({}, arms(60, 90)), P({ t: 5, l: 55, k: 70, L: -60, K: 70, a: 60, e: 90, A: 60, E: 90 })], { s: 2.4 }),
  "shoulder-taps": M([P(PLANK, { a: 0, A: 0 }), P(PLANK, { A: 90, E: 0 })], { s: 1.2 }),
  "towel-row": M([P({ t: -22, l: -12 }, arms(88, 0)), P({ t: -22, l: -12 }, { a: -30, e: 110, A: -30, E: 110 })], { prop: "towel-a", anchor: [168, 62], s: 2 }),
  "russian-twist": M([P({ t: -35 }, legs(125, 60), arms(78, 0)), P({ t: -35 }, legs(125, 60), { a: 40, A: 40, e: 40, E: 40 })], { hip: true, s: 1.6 }),

  // dumbbell
  "goblet-squat": M([P({}, arms(40, 120)), P({ t: 25, ...legs(92, 104), a: 40, A: 40, e: 120, E: 120 })], { prop: "db", s: 2.4 }),
  "db-rdl": M([P({}, arms(0, 0)), P({ t: 75 }, legs(15, 12), arms(0, 0))], { prop: "db", s: 2.4 }),
  "db-reverse-lunge": M([P({}, arms(0)), P(LUNGE, arms(0))], { prop: "db", s: 2.4 }),
  "db-bulgarian": M([P({ t: 10, l: 80, k: 85, L: -30, K: 130 }, arms(0)), P({ t: 10, l: 60, k: 60, L: -30, K: 130 }, arms(0))], { prop: "db", s: 2.4, env: [{ k: "bench", at: "footF" }] }),
  "db-floor-press": M([P({ t: -90 }, legs(122, 92), { a: 100, e: -80, A: 100, E: -80 }), P({ t: -90 }, legs(122, 92), arms(170))], { prop: "db", hip: true, s: 2.2 }),
  "db-floor-fly": M([P({ t: -90 }, legs(122, 92), arms(170)), P({ t: -90 }, legs(122, 92), arms(95))], { v: "f", prop: "db", hip: true, s: 2.2 }),
  "db-one-arm-row": M([P({ t: 80 }, legs(20, 10), { a: 0, e: 0, A: 0 }), P({ t: 80 }, legs(20, 10), { a: -40, e: 100, A: 0 })], { prop: "db", s: 2 }),
  "db-bent-row": M([P({ t: 70 }, legs(15, 15), arms(0)), P({ t: 70 }, legs(15, 15), { a: -35, e: 95, A: -35, E: 95 })], { prop: "db", s: 2 }),
  "renegade-row": M([PLANK, P(PLANK, { a: -45, e: 100 })], { prop: "db", s: 2.2 }),
  "db-shoulder-press": M([P({}, { a: 40, e: 100, A: 40, E: 100 }), P(arms(170))], { v: "f", prop: "db", s: 2 }),
  "arnold-press": M([P({}, { a: 70, e: 130, A: 70, E: 130 }), P(arms(165))], { v: "f", prop: "db", s: 2.2 }),
  "lateral-raise": M([P(arms(8)), P(arms(88))], { v: "f", prop: "db", s: 2 }),
  "rear-delt-fly": M([P({ t: 70 }, legs(15, 15), arms(0)), P({ t: 70 }, legs(15, 15), arms(85))], { v: "f", prop: "db", s: 2 }),
  "db-curl": M([P(arms(5)), P(arms(10, 140))], { prop: "db", s: 1.8 }),
  "hammer-curl": M([P(arms(5)), P(arms(10, 140))], { prop: "db", s: 1.8 }),
  "oh-tricep-ext": M([P(arms(170, 0)), P({ a: 170, A: 170, e: -140, E: -140 })], { prop: "db", s: 2 }),
  "skull-crusher": M([P({ t: -90 }, legs(122, 92), arms(100)), P({ t: -90 }, legs(122, 92), { a: 100, A: 100, e: -110, E: -110 })], { prop: "db", hip: true, s: 2 }),
  "db-pullover": M([P({ t: -90 }, legs(122, 92), arms(170)), P({ t: -90 }, legs(122, 92), arms(-170))], { prop: "db", hip: true, s: 2.4 }),
  "db-shrug": M([P(arms(2)), P(arms(10), { t: 0, h: 0 })], { v: "f", prop: "db", s: 1.4 }),
  thruster: M([P(SQUAT, { a: 40, A: 40, e: 120, E: 120 }), P({ a: 170, A: 170, e: 0, E: 0 })], { prop: "db", s: 2 }),
  "db-swing": M([P({ t: 55 }, legs(35, 45), arms(10)), P({ t: 0 }, arms(95))], { prop: "db", s: 1.4 }),
  "db-russian-twist": M([P({ t: -35 }, legs(125, 60), arms(78, 0)), P({ t: -35 }, legs(125, 60), { a: 40, A: 40, e: 40, E: 40 })], { prop: "db", hip: true, s: 1.6 }),
  "db-side-bend": M([P({ t: -14 }, arms(0)), P({ t: 14 }, arms(0))], { v: "f", prop: "db", s: 2 }),
  "farmers-carry": M([P({ l: 20, L: -15 }, arms(0)), P({ l: -15, L: 20 }, arms(0))], { prop: "db", s: 1.2 }),
  "db-halo": M([P(arms(60, 130)), P(arms(150, 130))], { v: "f", prop: "db", s: 2.4 }),
  "db-calf-raise": M([P(arms(2)), P({ j: 6 }, arms(2))], { prop: "db", s: 1.6 }),
  "db-sumo-squat": M([P({}, arms(2)), P({ l: 42, L: 42, k: 42, K: 42, a: 2, A: 2 })], { v: "f", prop: "db", s: 2.2 }),
  "db-hip-thrust": M([P({ t: -70 }, legs(40, 70), arms(80, 0)), P({ t: -88, h: 0 }, legs(88, 88), arms(80, 0))], { prop: "db", hip: true, s: 2.2 }),
  "db-woodchop": M([P({ t: -10 }, arms(160), legs(20, 20)), P({ t: 40 }, arms(30), legs(40, 40))], { prop: "db", s: 1.6 }),
  "curl-press": M([P(arms(5)), P(arms(10, 140)), P(arms(170))], { prop: "db", s: 2.4 }),
  "db-step-up": M([P({ l: 20, L: 0 }, arms(0)), P({ l: 60, k: 20, L: 0, a: 0, A: 0 })], { prop: "db", s: 2, env: [{ k: "step", at: "footN", f: 1 }] }),

  // band
  "band-pull-apart": M([P(arms(90)), P(arms(90), { e: 0 })], { v: "f", prop: "band-h", s: 1.8 }),
  "band-row": M([P({ t: 12 }, legs(8, 8), arms(88, 0)), P({ t: 12 }, legs(8, 8), { a: -30, e: 110, A: -30, E: 110 })], { prop: "band-a", anchor: [168, 62], s: 2 }),
  "band-pulldown": M([P(arms(170)), P({ a: 40, e: 90, A: 40, E: 90 })], { v: "f", prop: "band-a", s: 2, anchor: [100, 4] }),
  "band-chest-press": M([P(arms(60, 110)), P(arms(92, 0))], { prop: "band-a", s: 2, anchor: [30, 62] }),
  "band-push-up": M([PLANK, PLANK_LOW], { prop: "band-h", s: 2 }),
  "band-oh-press": M([P({}, { a: 40, e: 100, A: 40, E: 100 }), P(arms(170))], { v: "f", prop: "band-f", s: 2 }),
  "band-lat-raise": M([P(arms(8)), P(arms(85))], { v: "f", prop: "band-f", s: 2 }),
  "band-curl": M([P(arms(5)), P(arms(10, 140))], { prop: "band-f", s: 1.8 }),
  "band-tri-ext": M([P({ t: 25 }, { a: 20, e: 100, A: 20, E: 100 }), P({ t: 25 }, arms(-10, 0))], { prop: "band-a", s: 2, anchor: [60, 4] }),
  "band-face-pull": M([P(arms(92, 0)), P({ a: 95, e: 110, A: 95, E: 110 })], { prop: "band-a", s: 2, anchor: [168, 50] }),
  "band-squat": M([P(arms(90, 90)), P(SQUAT, { a: 70, e: 90, A: 70, E: 90 })], { prop: "band-f", s: 2.4 }),
  "band-good-morning": M([P({}, arms(60, 110)), P({ t: 65 }, legs(12, 12), arms(60, 110))], { prop: "band-f", s: 2.4 }),
  "band-bridge": M([LYING, BRIDGE_UP], { prop: "band-k", hip: true, s: 2 }),
  "band-lateral-walk": M([P({ t: 5, l: 28, k: 40, L: 4, K: 40, a: 40, A: 40 }), P({ t: 5, l: 6, k: 40, L: 6, K: 40, a: 40, A: 40 })], { v: "f", prop: "band-l", s: 1.4 }),
  "band-clamshell": M([P({ t: 90 }, { l: 60, k: 110, L: 60, K: 110, a: 20, A: 20, e: 40, E: 40 }), P({ t: 90 }, { l: 60, k: 110, L: 100, K: 120, a: 20, A: 20, e: 40, E: 40 })], { prop: "band-k", hip: true, s: 2 }),
  "band-kickback": M([P({ t: 80 }, { l: 20, k: 80, L: 0, K: 90, a: 0, A: 0 }), P({ t: 80 }, { l: -55, k: 15, L: 0, K: 90, a: 0, A: 0 })], { prop: "band-l", s: 2, env: [{ k: "mat" }] }),
  "band-deadlift": M([P({}, arms(0)), P({ t: 70 }, legs(15, 15), arms(0))], { prop: "band-f", s: 2.4 }),
  "pallof-press": M([P({}, arms(40, 120)), P(arms(92, 0))], { prop: "band-a", s: 2.4, anchor: [30, 66] }),
  "band-upright-row": M([P(arms(2)), P({ a: 60, e: 120, A: 60, E: 120 })], { prop: "band-f", s: 2 }),
  "band-split-squat": M([P({ t: 0, l: 70, k: 70, L: -30, K: 40 }, { a: 10, A: 10 }), P({ t: 0, l: 85, k: 85, L: -30, K: 100 }, { a: 10, A: 10 })], { prop: "band-f", s: 2.4 }),
  "band-fire-hydrant": M([P({ t: 90 }, { l: 0, k: 90, L: 0, K: 90, a: 0, A: 0 }), P({ t: 90 }, { l: 0, k: 90, L: 70, K: 90, a: 0, A: 0 })], { v: "f", prop: "band-k", s: 2, env: [{ k: "mat" }] }),

  // stretch
  "quad-stretch": M([P({ l: -5, k: 130, a: -45, e: 27 }), P({ l: -8, k: 138, a: -48, e: 25 })], { s: 3 }),
  "hamstring-stretch": M([P(SIT, { t: 10 }, arms(80, 0)), P(SIT, { t: 50 }, arms(85, 0))], { hip: true, s: 3 }),
  "hip-flexor-stretch": M([P({ t: 0, l: 82, k: 82, L: -5, K: 85 }, arms(170)), P({ t: -6, l: 82, k: 82, L: -12, K: 85 }, arms(170))], { s: 3 }),
  "figure-four": M([P(LYING, { L: 130, K: 0 }), P(LYING, { L: 138, K: 5, l: 128 })], { hip: true, s: 3 }),
  "childs-pose": M([P({ t: 70 }, { l: 60, k: 150, L: 60, K: 150, a: 90, A: 90, e: 0, E: 0 }), P({ t: 82 }, { l: 60, k: 150, L: 60, K: 150, a: 100, A: 100, e: 0, E: 0 })], { hip: true, s: 3 }),
  cobra: M([P({ t: 80 }, legs(-90, 0), { a: -20, e: 20, A: -20, E: 20 }), P({ t: 45, h: -10 }, legs(-90, 0), { a: -30, e: 30, A: -30, E: 30 })], { hip: true, s: 3 }),
  "cross-shoulder": M([P({ a: -85, e: 0, A: 55, E: 70 }), P({ a: -90, e: 0, A: 60, E: 80 })], { v: "f", s: 3 }),
  "tricep-stretch": M([P({ a: 170, e: -150, A: 120, E: -70 }), P({ a: 172, e: -155, A: 125, E: -80 })], { s: 3 }),
  "doorway-chest": M([P({ t: 0 }, { a: 80, e: 80, A: 80, E: 80 }), P({ t: 8 }, { a: 80, e: 80, A: 80, E: 80 })], { v: "f", s: 3, env: [{ k: "door", w: 30 }] }),
  "calf-stretch": M([P({ t: 18, l: -22, L: 35, K: 50, a: 100, A: 100, e: 0, E: 0 }), P({ t: 26, l: -26, L: 38, K: 55, a: 100, A: 100, e: 0, E: 0 })], { s: 3, env: [{ k: "wall", at: "handN" }] }),
  butterfly: M([P({ t: 10 }, { l: 85, k: 175, L: 85, K: 175, a: 30, A: 30, e: 20, E: 20 }), P({ t: 45 }, { l: 85, k: 175, L: 85, K: 175, a: 40, A: 40, e: 20, E: 20 })], { v: "f", hip: true, s: 3 }),
  "spinal-twist": M([P({ t: -90 }, { l: 100, k: 90, L: 100, K: 90, a: 90, A: 90, e: 0, E: 0 }), P({ t: -90 }, { l: 130, k: 90, L: 130, K: 90, a: 90, A: 90, e: 0, E: 0 })], { v: "f", hip: true, s: 3 }),
  "neck-stretch": M([P({ h: -5 }, arms(5)), P({ h: -45 }, arms(5))], { v: "f", s: 3 }),
  "forward-fold": M([P({ t: 20 }, arms(10)), P({ t: 150 }, arms(5))], { s: 3 }),
  "thread-needle": M([P({ t: 90 }, legs(0, 90), { a: 0, A: 0 }), P({ t: 104, h: 22 }, legs(0, 90), { a: 20, e: 0, A: 0 })], { s: 3, env: [{ k: "mat" }] }),
  "biceps-wall": M([P({ t: 0 }, { a: 90, e: 0, A: 0 }), P({ t: 10 }, { a: 90, e: 0, A: 0 })], { s: 3, env: [{ k: "wall", at: "handN" }] }),
  "happy-baby": M([P({ t: -90 }, { l: 150, k: 100, L: 150, K: 100, a: 130, A: 130, e: 0, E: 0 }), P({ t: -90 }, { l: 160, k: 100, L: 160, K: 100, a: 135, A: 135, e: 0, E: 0 })], { v: "f", hip: true, s: 3 }),
  "standing-side-bend": M([P({ t: 0 }, arms(170)), P({ t: 22 }, arms(170))], { v: "f", s: 3 }),
  pigeon: M([P({ t: 15 }, { l: 85, k: 150, L: -90, K: 0, a: 20, A: 20, e: 0, E: 0 }), P({ t: 60 }, { l: 85, k: 150, L: -90, K: 0, a: 60, A: 60, e: 0, E: 0 })], { hip: true, s: 3 }),
  "wrist-stretch": M([P(arms(80, 0)), P(arms(80, 0), { a: 85 })], { s: 3 }),
};
