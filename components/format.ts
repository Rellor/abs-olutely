import { EX_BY_ID } from "@/lib/exercises";
import type { PlanItem } from "@/lib/types";

export const fmtTime = (s: number) => {
  const m = Math.floor(s / 60);
  const r = Math.round(s % 60);
  return m ? (r ? `${m}:${String(r).padStart(2, "0")}` : `${m} min`) : `${r} s`;
};

export function prescription(item: PlanItem) {
  const ex = EX_BY_ID[item.exId];
  const side = ex?.perSide ? ", each side" : "";
  const work = item.seconds ? `${item.seconds} seconds` : `${item.reps} reps`;
  const parts = [item.sets > 1 ? `${item.sets} sets of ${work}${side}` : `${work}${side}`];
  if (item.weightKg) parts.push(`${item.weightKg} kg`);
  if (item.band) parts.push(`${item.band} band`);
  if (item.rest && item.sets > 1) parts.push(`rest ${item.rest} s between`);
  return parts.join(" · ");
}
