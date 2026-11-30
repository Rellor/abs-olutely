export type Category =
  | "warmup"
  | "dance-warmup"
  | "dance"
  | "cardio"
  | "bodyweight"
  | "dumbbell"
  | "band"
  | "stretch";

export type Equipment = "none" | "dumbbell" | "band";
export type BodyPart = "chest" | "back" | "shoulders" | "arms" | "core" | "legs" | "glutes" | "full";
export type Focus = "full" | "upper" | "lower" | "core" | "arms" | "chest" | "back" | "shoulders" | "legs";
export type Intensity = 1 | 2 | 3;

export interface Exercise {
  id: string;
  name: string;
  category: Category;
  equipment: Equipment;
  parts: BodyPart[];
  timed: boolean;
  perSide: boolean;
  highImpact: boolean;
  level: 1 | 2 | 3;
  weightFactor?: number;
  anchor?: boolean;
  steps: string[];
  tip: string;
}

export interface Config {
  minutes: number;
  strength: boolean;
  cardio: boolean;
  dance: boolean;
  warmup: boolean;
  stretch: boolean;
  focus: Focus[];
  dumbbells: boolean;
  band: boolean;
  loadMode: "intensity" | "weight";
  intensity: Intensity;
  maxWeight: number;
  lowImpact: boolean;
  excluded: string[];
}

export type Block = "warmup" | "main" | "stretch";

export interface PlanItem {
  uid: string;
  exId: string;
  block: Block;
  sets: number;
  reps?: number;
  seconds?: number;
  rest: number;
  weightKg?: number;
  band?: "light" | "medium" | "heavy";
  est: number;
}

export interface Plan {
  id: string;
  name: string;
  createdAt: number;
  config: Config;
  items: PlanItem[];
}
