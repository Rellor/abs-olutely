"use client";
import { useEffect, useMemo, useState } from "react";
import { EX_BY_ID } from "@/lib/exercises";
import type { Plan } from "@/lib/types";
import { HowTo } from "./HowTo";
import { Motion, Tools } from "./Motion";

type Step = { kind: "work" | "rest"; exId: string; label: string; seconds?: number; reps?: number; detail: string };

function buildSteps(plan: Plan): Step[] {
  const steps: Step[] = [];
  plan.items.forEach((it, i) => {
    const ex = EX_BY_ID[it.exId];
    if (!ex) return;
    const sides = ex.perSide ? ["left side", "right side"] : [""];
    for (let s = 1; s <= it.sets; s++) {
      for (const side of sides) {
        const bits = [it.sets > 1 ? `Set ${s} of ${it.sets}` : "", side, it.weightKg ? `${it.weightKg} kg` : "", it.band ? `${it.band} band` : ""].filter(Boolean);
        steps.push({ kind: "work", exId: ex.id, label: ex.name, seconds: it.seconds, reps: it.reps, detail: bits.join(", ") });
      }
      const last = i === plan.items.length - 1 && s === it.sets;
      if (it.rest > 0 && !last) {
        const next = s < it.sets ? ex : EX_BY_ID[plan.items[i + 1]?.exId];
        steps.push({ kind: "rest", exId: next?.id ?? ex.id, label: "Rest", seconds: it.rest, detail: `Up next: ${next?.name ?? ""}` });
      }
    }
  });
  return steps;
}

function beep(freq = 880, ms = 160) {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = freq;
    g.gain.value = 0.08;
    o.connect(g).connect(ctx.destination);
    o.start();
    setTimeout(() => { o.stop(); ctx.close(); }, ms);
  } catch { /* no audio */ }
}

export function Player({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const steps = useMemo(() => buildSteps(plan), [plan]);
  const [i, setI] = useState(0);
  const [left, setLeft] = useState<number | null>(steps[0]?.seconds ?? null);
  const [running, setRunning] = useState(false);
  const [showHow, setShowHow] = useState(false);
  const step = steps[i];
  const ex = step ? EX_BY_ID[step.exId] : undefined;

  const go = (n: number) => {
    const k = Math.max(0, Math.min(steps.length, n));
    setI(k);
    setLeft(steps[k]?.seconds ?? null);
    setShowHow(false);
  };

  useEffect(() => {
    if (!running || steps[i]?.seconds == null) return;
    const t = setInterval(() => setLeft((v) => (v ?? 0) - 1), 1000);
    return () => clearInterval(t);
  }, [running, i, steps]);

  useEffect(() => {
    if (!running || left === null) return;
    if (left > 0 && left <= 3) beep(660, 90);
    if (left <= 0) {
      beep(990, 250);
      go(i + 1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left]);

  if (!step) {
    return (
      <div className="player done">
        <h2>Workout done</h2>
        <p>Did you crush it? Abs-olutely. Drink some water.</p>
        <button className="btn" onClick={onClose}>Back to my workout</button>
      </div>
    );
  }

  const progress = (i / steps.length) * 100;

  return (
    <div className={`player ${step.kind}`} data-cat={ex?.category}>
      <div className="player-top">
        <button className="btn small ghost" onClick={() => confirm("Stop this workout?") && onClose()}>Stop workout</button>
        <span>Step {i + 1} of {steps.length}</span>
      </div>
      <div className="progress"><span style={{ width: `${progress}%` }} /></div>
      <p className="player-detail">{step.detail}</p>
      <h2 className="player-name">{step.label}</h2>
      {ex && step.kind === "work" && <div className="player-fig"><Motion id={ex.id} /><Tools id={ex.id} /></div>}
      <div className="player-count" aria-live="polite">
        {step.seconds != null ? `${left ?? step.seconds}` : `${step.reps}`}
        <small>{step.seconds != null ? "seconds left" : "reps"}</small>
      </div>
      <div className="player-controls">
        <button className="btn ghost" onClick={() => go(i - 1)} disabled={i === 0}>Back</button>
        {step.seconds != null ? (
          <button className="btn primary" onClick={() => setRunning((r) => !r)}>{running ? "Pause" : i === 0 && !running ? "Start timer" : "Resume"}</button>
        ) : (
          <button className="btn primary" onClick={() => { go(i + 1); setRunning(true); }}>Done</button>
        )}
        <button className="btn ghost" onClick={() => go(i + 1)}>Skip</button>
      </div>
      {ex && step.kind === "work" && (
        <div className="player-how">
          <button className="link" onClick={() => setShowHow((s) => !s)}>{showHow ? "Hide how to" : "How to do it"}</button>
          {showHow && <HowTo ex={ex} />}
        </div>
      )}
    </div>
  );
}
