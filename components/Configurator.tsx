"use client";
import { useState } from "react";
import { EXERCISES } from "@/lib/exercises";
import { matchCount } from "@/lib/generator";
import type { Config, Focus, Intensity } from "@/lib/types";

export const FOCUS: { v: Focus; label: string }[] = [
  { v: "full", label: "Whole body" },
  { v: "upper", label: "Upper body" },
  { v: "lower", label: "Lower body" },
  { v: "core", label: "Belly (core)" },
  { v: "arms", label: "Arms" },
  { v: "chest", label: "Chest" },
  { v: "back", label: "Back" },
  { v: "shoulders", label: "Shoulders" },
  { v: "legs", label: "Legs & bum" },
];

const DANCE_HINT: Record<number, string> = {
  1: "Gentle pace, no jumping, long breaks",
  2: "Steady pace, medium breaks",
  3: "Big moves, longer dances, short breaks",
};

export const INTENSITY: { v: Intensity; label: string; hint: string }[] = [
  { v: 1, label: "Easy", hint: "Light weights, no jumping, long rests" },
  { v: 2, label: "Medium", hint: "Steady pace, medium weights" },
  { v: 3, label: "Hard", hint: "Heavier weights, more sets, short rests" },
];

const TIMES = [10, 15, 20, 30, 45, 60, 90];

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

function Kind({ on, onClick, title, hint }: { on: boolean; onClick: () => void; title: string; hint: string }) {
  return (
    <button type="button" className={`kind ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>
      <span className="kind-name">{title}</span>
      <span className="kind-hint">{hint}</span>
    </button>
  );
}

function Step({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <fieldset className="step">
      <legend>
        <span className="step-num" aria-hidden>{n}</span>
        {title}
      </legend>
      {sub && <p className="hint step-sub">{sub}</p>}
      {children}
    </fieldset>
  );
}

export function Configurator({ cfg, set, onMake }: { cfg: Config; set: (c: Config) => void; onMake: () => void }) {
  const [term, setTerm] = useState("");
  const up = (patch: Partial<Config>) => set({ ...cfg, ...patch });

  const toggleFocus = (f: Focus) => {
    if (f === "full") return up({ focus: ["full"] });
    const rest = cfg.focus.filter((x) => x !== "full");
    const next = rest.includes(f) ? rest.filter((x) => x !== f) : [...rest, f];
    up({ focus: next.length ? next : ["full"] });
  };

  const addExcluded = () => {
    const t = term.trim();
    if (!t || cfg.excluded.some((x) => x.toLowerCase() === t.toLowerCase())) return setTerm("");
    up({ excluded: [...cfg.excluded, t] });
    setTerm("");
  };

  const noKind = !cfg.strength && !cfg.cardio && !cfg.dance;
  const byWeight = cfg.loadMode === "weight" && !cfg.dance;

  return (
    <form className="config" onSubmit={(e) => { e.preventDefault(); onMake(); }}>
      <Step n={1} title="How much time do you have?">
        <div className="chips">
          {TIMES.map((m) => (
            <Toggle key={m} on={cfg.minutes === m} onClick={() => up({ minutes: m })}>{m} min</Toggle>
          ))}
        </div>
      </Step>

      <Step n={2} title="What do you feel like doing?" sub="Dance is its own session. Strength and cardio can be mixed.">
        <div className="kinds">
          <Kind on={!cfg.dance && cfg.strength} onClick={() => up({ dance: false, strength: cfg.dance ? true : !cfg.strength })} title="Strength" hint="Get stronger" />
          <Kind on={!cfg.dance && cfg.cardio} onClick={() => up({ dance: false, cardio: !cfg.cardio, strength: cfg.dance ? false : cfg.strength })} title="Cardio" hint="Get your heart going" />
          <Kind on={cfg.dance} onClick={() => up({ dance: true })} title="Dance" hint="Dance moves and what makes you a better dancer" />
        </div>
        {noKind && <p className="hint">Nothing picked, so we’ll use Strength.</p>}
      </Step>

      {!cfg.dance && (
        <Step n={3} title="Which body parts?" sub="Pick one or more, or leave it on whole body.">
          <div className="chips">
            {FOCUS.map((f) => (
              <Toggle key={f.v} on={cfg.focus.includes(f.v)} onClick={() => toggleFocus(f.v)}>
                {f.label}
              </Toggle>
            ))}
          </div>
        </Step>
      )}

      {!cfg.dance && (
        <Step n={4} title="What equipment do you have?" sub="No equipment? Leave both off. You’ll still get a full workout.">
          <div className="chips">
            <Toggle on={cfg.dumbbells} onClick={() => up({ dumbbells: !cfg.dumbbells })}>Dumbbells</Toggle>
            <Toggle on={cfg.band} onClick={() => up({ band: !cfg.band })}>Resistance band</Toggle>
          </div>
        </Step>
      )}

      {(!byWeight || cfg.dance) && (
        <Step n={cfg.dance ? 3 : 5} title={cfg.dance ? "How energetic?" : "How hard should it be?"}>
          <div className="intensity">
            {INTENSITY.map((x) => (
              <button
                type="button"
                key={x.v}
                className={`level l${x.v} ${cfg.intensity === x.v ? "on" : ""}`}
                aria-pressed={cfg.intensity === x.v}
                onClick={() => up({ intensity: x.v })}
              >
                <span className="level-name">{x.label}</span>
                <span className="level-hint">{cfg.dance ? DANCE_HINT[x.v] : x.hint}</span>
              </button>
            ))}
          </div>
        </Step>
      )}

      <details className="more">
        <summary>More options</summary>
        <div className="more-body">
          <div className="opt">
            <p className="opt-title">Extras</p>
            <div className="chips">
              <Toggle on={cfg.warmup} onClick={() => up({ warmup: !cfg.warmup })}>Start with a warm-up</Toggle>
              <Toggle on={cfg.stretch} onClick={() => up({ stretch: !cfg.stretch })}>End with stretching</Toggle>
              <Toggle on={cfg.lowImpact} onClick={() => up({ lowImpact: !cfg.lowImpact })}>No jumping</Toggle>
            </div>
          </div>

          {!cfg.dance && (
          <div className="opt">
            <p className="opt-title">Pick weights yourself</p>
            <div className="chips">
              <Toggle on={byWeight} onClick={() => up({ loadMode: byWeight ? "intensity" : "weight" })}>
                Use my heaviest dumbbell instead of Easy / Medium / Hard
              </Toggle>
            </div>
            {byWeight && (
              <label className="weight">
                <span>Heaviest dumbbell, in kg (one hand)</span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  step={0.5}
                  value={cfg.maxWeight}
                  onChange={(e) => up({ maxWeight: Math.max(1, Number(e.target.value) || 1) })}
                />
                {!cfg.dumbbells && <span className="hint">Turn on Dumbbells in step 4 to use this.</span>}
              </label>
            )}
          </div>
          )}

          <div className="opt">
            <p className="opt-title">Exercises you never want</p>
            <div className="exclude">
              <input
                list="exercise-names"
                value={term}
                placeholder="Type a name, like burpee"
                onChange={(e) => setTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addExcluded();
                  }
                }}
                aria-label="Exercise to skip"
              />
              <button type="button" className="btn small" onClick={addExcluded}>Add</button>
              <datalist id="exercise-names">
                {EXERCISES.map((x) => (
                  <option key={x.id} value={x.name} />
                ))}
              </datalist>
            </div>
            {cfg.excluded.length > 0 && (
              <ul className="excluded">
                {cfg.excluded.map((t) => (
                  <li key={t}>
                    <span>
                      {t} <small>({matchCount(t)} hidden)</small>
                    </span>
                    <button type="button" aria-label={`Allow ${t} again`} onClick={() => up({ excluded: cfg.excluded.filter((x) => x !== t) })}>
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </details>

      <div className="cta">
        <button type="submit" className="btn primary big">Make my workout</button>
      </div>
    </form>
  );
}
