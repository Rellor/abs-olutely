import { EXERCISES, EX_BY_ID } from "./exercises";
import type { BodyPart, Block, Category, Config, Exercise, Focus, Intensity, Plan, PlanItem } from "./types";

export const DEFAULT_CONFIG: Config = {
  minutes: 30,
  strength: true,
  cardio: false,
  dance: false,
  warmup: true,
  stretch: true,
  focus: ["full"],
  dumbbells: false,
  band: false,
  loadMode: "intensity",
  intensity: 2,
  maxWeight: 10,
  lowImpact: false,
  excluded: [],
};

const ALL_PARTS: BodyPart[] = ["legs", "chest", "back", "core", "shoulders", "glutes", "arms"];

const FOCUS_PARTS: Record<Focus, BodyPart[]> = {
  full: ALL_PARTS,
  upper: ["chest", "back", "shoulders", "arms"],
  lower: ["legs", "glutes"],
  core: ["core"],
  arms: ["arms"],
  chest: ["chest"],
  back: ["back"],
  shoulders: ["shoulders"],
  legs: ["legs", "glutes"],
};

const P = {
  sets: [2, 3, 4],
  repsLoaded: [12, 10, 8],
  repsBody: [8, 12, 15],
  hold: [20, 30, 45],
  rest: [40, 50, 60],
  cardioWork: [30, 40, 45],
  cardioRest: [30, 20, 15],
  danceSecs: [60, 75, 90],
  danceRest: [15, 10, 5],
  dumbbellBase: [5, 9, 14],
};

const uid = () => Math.random().toString(36).slice(2, 10);
const idx = (i: Intensity) => i - 1;

export function targetParts(focus: Focus[]): BodyPart[] {
  if (focus.length === 0 || focus.includes("full")) return ALL_PARTS;
  const set = new Set<BodyPart>();
  focus.forEach((f) => FOCUS_PARTS[f].forEach((p) => set.add(p)));
  return ALL_PARTS.filter((p) => set.has(p));
}

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
const normTerm = (s: string) => norm(s).replace(/s$/, "");

export function isExcluded(ex: Exercise, excluded: string[]) {
  const n = norm(ex.name);
  return excluded.some((t) => {
    const q = normTerm(t);
    return q.length > 1 && n.includes(q);
  });
}

export function matchCount(term: string) {
  return EXERCISES.filter((x) => isExcluded(x, [term])).length;
}

function hitsFocus(ex: Exercise, parts: BodyPart[]) {
  return ex.parts.includes("full") || ex.parts.some((p) => parts.includes(p));
}

function basePool(cfg: Config, intensity: Intensity) {
  return EXERCISES.filter((ex) => {
    if (isExcluded(ex, cfg.excluded)) return false;
    if (ex.equipment === "dumbbell" && !cfg.dumbbells) return false;
    if (ex.equipment === "band" && !cfg.band) return false;
    if (ex.highImpact && (cfg.lowImpact || intensity === 1)) return false;
    if (intensity === 1 && ex.level === 3) return false;
    return true;
  });
}

function score(ex: Exercise, cfg: Config, parts: BodyPart[], intensity: Intensity) {
  let s = 1;
  if (hitsFocus(ex, parts)) s += 2;
  if (ex.equipment !== "none") s += 1.5;
  if (intensity === 1 && ex.level === 1) s += 1;
  if (intensity === 3 && ex.level >= 2) s += 1;
  return s;
}

function weightedPick(list: Exercise[], cfg: Config, parts: BodyPart[], intensity: Intensity) {
  if (!list.length) return undefined;
  const scores = list.map((x) => score(x, cfg, parts, intensity));
  let r = Math.random() * scores.reduce((a, b) => a + b, 0);
  for (let i = 0; i < list.length; i++) {
    r -= scores[i];
    if (r <= 0) return list[i];
  }
  return list[list.length - 1];
}

export function estimate(item: Omit<PlanItem, "est">): number {
  const ex = EX_BY_ID[item.exId];
  const side = ex?.perSide ? 2 : 1;
  const work = item.seconds ?? (item.reps ?? 10) * 3;
  return item.sets * (work * side + item.rest);
}

function effIntensity(cfg: Config): Intensity {
  return cfg.loadMode === "weight" && !cfg.dance ? 2 : cfg.intensity;
}

export function makeItem(ex: Exercise, block: Block, cfg: Config): PlanItem {
  const I = effIntensity(cfg);
  const i = idx(I);
  let item: Omit<PlanItem, "est">;

  if (block === "warmup") {
    item = { uid: uid(), exId: ex.id, block, sets: 1, seconds: ex.category === "dance-warmup" ? 45 : 40, rest: 0 };
  } else if (block === "stretch") {
    item = { uid: uid(), exId: ex.id, block, sets: 1, seconds: 30, rest: 0 };
  } else if (ex.category === "cardio") {
    item = { uid: uid(), exId: ex.id, block, sets: 2, seconds: P.cardioWork[i], rest: P.cardioRest[i] };
  } else if (ex.category === "dance") {
    item = { uid: uid(), exId: ex.id, block, sets: 1, seconds: P.danceSecs[i], rest: P.danceRest[i] };
  } else {
    const loaded = ex.equipment !== "none";
    const levelAdj = (ex.level - 1) * 2;
    item = {
      uid: uid(),
      exId: ex.id,
      block,
      sets: P.sets[i],
      rest: P.rest[i],
      ...(ex.timed
        ? { seconds: P.hold[i] }
        : { reps: Math.max(5, (loaded ? P.repsLoaded[i] : P.repsBody[i]) - (loaded ? 0 : levelAdj)) }),
    };
    if (ex.equipment === "dumbbell" && ex.weightFactor) {
      const base = cfg.loadMode === "weight" ? cfg.maxWeight : P.dumbbellBase[i];
      let w = Math.round(base * ex.weightFactor * 2) / 2;
      w = Math.max(1, w);
      if (cfg.loadMode === "weight") w = Math.min(w, cfg.maxWeight);
      item.weightKg = w;
    }
    if (ex.equipment === "band") item.band = (["light", "medium", "heavy"] as const)[i];
  }
  return { ...item, est: estimate(item) };
}

function categoriesFor(kind: "strength" | "cardio" | "dance", cfg: Config): Category[] {
  if (kind === "cardio") return ["cardio"];
  if (kind === "dance") return ["dance"];
  const c: Category[] = ["bodyweight"];
  if (cfg.dumbbells) c.push("dumbbell");
  if (cfg.band) c.push("band");
  return c;
}

function fill(
  budget: number,
  pick: (round: number) => Exercise | undefined,
  block: Block,
  cfg: Config,
  used: Set<string>
): PlanItem[] {
  const out: PlanItem[] = [];
  let acc = 0;
  for (let round = 0; round < 60 && acc < budget - 20; round++) {
    const ex = pick(round);
    if (!ex) break;
    let item = makeItem(ex, block, cfg);
    if (acc + item.est > budget + 30) {
      // try trimming sets to make it fit
      while (item.sets > 1 && acc + item.est > budget + 30) {
        const sets = item.sets - 1;
        item = { ...item, sets, est: estimate({ ...item, sets }) };
      }
      if (acc + item.est > budget + 45 || (item.sets < 2 && block === "main" && !ex.timed && ex.category !== "dance")) {
        if (out.length) break;
      }
    }
    used.add(ex.id);
    out.push(item);
    acc += item.est;
  }
  return out;
}

// Exercises that make you a better dancer: balance, core, leg strength, hips, flexibility.
const DANCE_SUPPORT = [
  "curtsy-lunge", "sumo-squat", "reverse-lunge", "calf-raise", "single-leg-bridge", "glute-bridge",
  "plank", "side-plank", "dead-bug", "bird-dog", "hollow-hold", "leg-raises", "step-up", "wall-sit",
  "superman", "bicycle-crunch", "squat",
];
const DANCE_STRETCH = [
  "hip-flexor-stretch", "hamstring-stretch", "butterfly", "pigeon", "forward-fold", "figure-four",
  "quad-stretch", "calf-stretch", "happy-baby", "childs-pose", "spinal-twist", "standing-side-bend", "thread-needle",
];

function generateDance(cfg: Config): Plan {
  const I = effIntensity(cfg);
  const total = cfg.minutes * 60;
  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const warmT = cfg.warmup ? clamp(total * 0.15, 90, 600) : 0;
  const stretchT = cfg.stretch ? clamp(total * 0.15, 90, 600) : 0;
  const mainT = Math.max(120, total - warmT - stretchT);
  const pool = basePool({ ...cfg, dumbbells: false, band: false }, I);
  const used = new Set<string>();
  const pickIn = (cats: Category[], ids?: string[]) => () => {
    const cand = pool.filter((x) => cats.includes(x.category) && !used.has(x.id) && (!ids || ids.includes(x.id)));
    return weightedPick(cand, cfg, ALL_PARTS, I);
  };
  const items: PlanItem[] = [];
  if (cfg.warmup) items.push(...fill(warmT, pickIn(["dance-warmup"]), "warmup", cfg, used));
  // Dance moves first, then a short block of strength and balance work that helps dancing.
  const supportT = mainT * 0.25;
  items.push(...fill(mainT - supportT, pickIn(["dance"]), "main", cfg, used));
  items.push(...fill(supportT, pickIn(["bodyweight"], DANCE_SUPPORT), "main", cfg, used));
  if (cfg.stretch) items.push(...fill(stretchT, pickIn(["stretch"], DANCE_STRETCH), "stretch", cfg, used));
  return { id: uid(), name: planName(cfg), createdAt: Date.now(), config: cfg, items };
}

export function generate(cfg: Config): Plan {
  if (cfg.dance) return generateDance(cfg);
  const I = effIntensity(cfg);
  const total = cfg.minutes * 60;
  const parts = targetParts(cfg.focus);
  const pool = basePool(cfg, I);
  const used = new Set<string>();
  const kinds = (["strength", "cardio"] as const).filter((k) => cfg[k]);
  if (!kinds.length) kinds.push("strength" as never);

  const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
  const warmT = cfg.warmup ? clamp(total * 0.15, 90, 600) : 0;
  const stretchT = cfg.stretch ? clamp(total * 0.15, 90, 600) : 0;
  const mainT = Math.max(120, total - warmT - stretchT);

  const pickFrom = (cats: Category[], preferFocus = true) => () => {
    const cand = pool.filter((x) => cats.includes(x.category) && !used.has(x.id));
    const focused = preferFocus ? cand.filter((x) => hitsFocus(x, parts)) : cand;
    return weightedPick(focused.length ? focused : cand, cfg, parts, I);
  };

  const items: PlanItem[] = [];

  if (cfg.warmup) {
    const cats: Category[] = ["warmup"];
    items.push(...fill(warmT, pickFrom(cats), "warmup", cfg, used));
  }

  const weightOf = (k: (typeof kinds)[number]) => (k === "strength" ? 1.5 : 1);
  const weightSum = kinds.reduce((a, k) => a + weightOf(k), 0);
  for (const kind of kinds) {
    const per = (mainT * weightOf(kind)) / weightSum;
    const cats = categoriesFor(kind, cfg);
    if (kind === "strength") {
      const order = [...parts].sort(() => Math.random() - 0.5);
      const pickStrength = (round: number) => {
        for (let k = 0; k < order.length; k++) {
          const p = order[(round + k) % order.length];
          const cand = pool.filter((x) => cats.includes(x.category) && !used.has(x.id) && x.parts.includes(p));
          const ex = weightedPick(cand, cfg, parts, I);
          if (ex) return ex;
        }
        return undefined;
      };
      items.push(...fill(per, pickStrength, "main", cfg, used));
    } else {
      items.push(...fill(per, pickFrom(cats, kind === "cardio"), "main", cfg, used));
    }
  }

  if (cfg.stretch) items.push(...fill(stretchT, pickFrom(["stretch"]), "stretch", cfg, used));

  return { id: uid(), name: planName(cfg), createdAt: Date.now(), config: cfg, items };
}

export function planName(cfg: Config) {
  if (cfg.dance) return `${cfg.minutes}-min dance session`;
  const kinds = [cfg.strength && "strength", cfg.cardio && "cardio"].filter(Boolean) as string[];
  const focus = cfg.focus.includes("full") ? "full body" : cfg.focus.join(" + ");
  return `${cfg.minutes}-min ${kinds.join(" & ") || "workout"}, ${focus}`;
}

export function swapItem(plan: Plan, itemUid: string, cfg: Config): Plan {
  const item = plan.items.find((x) => x.uid === itemUid);
  if (!item) return plan;
  const old = EX_BY_ID[item.exId];
  const I = effIntensity(cfg);
  const parts = targetParts(cfg.focus);
  const used = new Set(plan.items.map((x) => x.exId));
  const strengthCats: Category[] = ["bodyweight", "dumbbell", "band"];
  const sameGroup = (x: Exercise) =>
    strengthCats.includes(old.category) ? strengthCats.includes(x.category) : x.category === old.category;
  const inDance = (x: Exercise) =>
    !cfg.dance || x.category === "dance" || x.category === "dance-warmup" || DANCE_SUPPORT.includes(x.id) || DANCE_STRETCH.includes(x.id);
  const pool = basePool(cfg.dance ? { ...cfg, dumbbells: false, band: false } : cfg, I).filter((x) => sameGroup(x) && inDance(x) && !used.has(x.id));
  const overlap = pool.filter((x) => x.parts.some((p) => old.parts.includes(p)));
  const ex = weightedPick(overlap.length ? overlap : pool, cfg, parts, I);
  if (!ex) return plan;
  const next = makeItem(ex, item.block, cfg);
  return { ...plan, items: plan.items.map((x) => (x.uid === itemUid ? next : x)) };
}

export function totalSeconds(plan: Plan) {
  return plan.items.reduce((a, b) => a + b.est, 0);
}
