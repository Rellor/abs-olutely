"use client";
import { useState } from "react";
import { EX_BY_ID } from "@/lib/exercises";
import { totalSeconds } from "@/lib/generator";
import type { Block, Plan } from "@/lib/types";
import { HowTo } from "./HowTo";
import { Motion } from "./Motion";
import { fmtTime, prescription } from "./format";

const BLOCK_LABEL: Record<Block, string> = { warmup: "1. Warm-up", main: "2. Main workout", stretch: "3. Stretching" };
const BLOCK_SHORT: Record<Block, string> = { warmup: "Warm-up", main: "Workout", stretch: "Stretch" };
const CAT_NAME: Record<string, string> = {
  warmup: "Warm-up", "dance-warmup": "Dance warm-up", dance: "Dance", cardio: "Cardio",
  bodyweight: "Bodyweight", dumbbell: "Dumbbells", band: "Band", stretch: "Stretch",
};

export function Timeline({ plan }: { plan: Plan }) {
  const total = totalSeconds(plan) || 1;
  const blocks = (["warmup", "main", "stretch"] as Block[])
    .map((b) => ({ b, t: plan.items.filter((x) => x.block === b).reduce((a, x) => a + x.est, 0) }))
    .filter((x) => x.t > 0);
  const cats = Array.from(new Set(plan.items.map((x) => EX_BY_ID[x.exId]?.category).filter(Boolean))) as string[];
  return (
    <div className="timeline">
      <div className="bar" aria-hidden>
        {plan.items.map((it) => (
          <span key={it.uid} data-cat={EX_BY_ID[it.exId]?.category} style={{ flexGrow: it.est }} />
        ))}
      </div>
      <div className="bar-labels" aria-hidden>
        {blocks.map((x) => (
          <span key={x.b} style={{ flexGrow: x.t }}>
            {BLOCK_SHORT[x.b]} <em>{fmtTime(x.t)}</em>
          </span>
        ))}
      </div>
      <p className="total">About {Math.round(total / 60)} minutes in total</p>
      <ul className="legend">
        {cats.map((c) => (
          <li key={c} data-cat={c}><span className="swatch" />{CAT_NAME[c] ?? c}</li>
        ))}
      </ul>
    </div>
  );
}

export function PlanView({
  plan,
  onSwap,
  onNever,
  readOnly,
}: {
  plan: Plan;
  onSwap?: (uid: string) => void;
  onNever?: (uid: string) => void;
  readOnly?: boolean;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const blocks = (["warmup", "main", "stretch"] as Block[]).filter((b) => plan.items.some((x) => x.block === b));

  if (!plan.items.length) {
    return <p className="empty">No exercises fit these settings. Allow more tools, skip fewer exercises, or turn off “No jumping”.</p>;
  }

  return (
    <div className="plan">
      {blocks.map((b) => (
        <section key={b} className="block">
          <h3>{BLOCK_LABEL[b]}</h3>
          <ol>
            {plan.items
              .filter((x) => x.block === b)
              .map((it) => {
                const ex = EX_BY_ID[it.exId];
                if (!ex) return null;
                const isOpen = open === it.uid;
                return (
                  <li key={it.uid} className="item" data-cat={ex.category}>
                    <button className="item-head" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : it.uid)}>
                      <span className="thumb"><Motion id={ex.id} /></span>
                      <span className="item-name">{ex.name}</span>
                      <span className="item-rx">{prescription(it)}</span>
                      <span className="item-more" aria-hidden>{isOpen ? "Hide" : "How to"}</span>
                    </button>
                    {isOpen && (
                      <div className="item-body">
                        <HowTo ex={ex} />
                        {!readOnly && (
                          <div className="item-actions">
                            <button className="btn small" onClick={() => onSwap?.(it.uid)}>Swap for a different one</button>
                            <button className="btn small ghost" onClick={() => onNever?.(it.uid)}>Don’t show this again</button>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
          </ol>
        </section>
      ))}
    </div>
  );
}
