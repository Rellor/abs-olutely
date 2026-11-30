"use client";
import { useState } from "react";
import { EXERCISES } from "@/lib/exercises";
import { matchCount } from "@/lib/generator";
import type { Config, Focus, Intensity } from "@/lib/types";

const FOCUS: { v: Focus; label: string }[] = [
  { v: "full", label: "Full body" },
  { v: "upper", label: "Upper body" },
  { v: "lower", label: "Lower body" },
  { v: "core", label: "Core" },
  { v: "arms", label: "Arms" },
  { v: "chest", label: "Chest" },
  { v: "back", label: "Back" },
  { v: "shoulders", label: "Shoulders" },
  { v: "legs", label: "Legs & glutes" },
];

const INTENSITY: { v: Intensity; label: string; hint: string }[] = [
  { v: 1, label: "Easy", hint: "Light weights, no jumping, longer rests" },
  { v: 2, label: "Moderate", hint: "Medium weights, steady pace" },
  { v: 3, label: "Hard", hint: "Heavier weights, more sets, short rests" },
];

function Toggle({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button type="button" className={`chip ${on ? "on" : ""}`} aria-pressed={on} onClick={onClick}>
      {children}
    </button>
  );
}

export function Configurator({ cfg, set }: { cfg: Config; set: (c: Config) => void }) {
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

  return (
    <form className="config" onSubmit={(e) => e.preventDefault()}>
      <fieldset>
        <legend>How long</legend>
        <div className="duration">
          <input
            type="range"
            min={10}
            max={90}
            step={5}
            value={cfg.minutes}
            onChange={(e) => up({ minutes: Number(e.target.value) })}
            aria-label="Workout length in minutes"
          />
          <output>{cfg.minutes} min</output>
        </div>
      </fieldset>

      <fieldset>
        <legend>What kind of session</legend>
        <div className="chips">
          <Toggle on={cfg.strength} onClick={() => up({ strength: !cfg.strength })}>Strength</Toggle>
          <Toggle on={cfg.cardio} onClick={() => up({ cardio: !cfg.cardio })}>Cardio</Toggle>
          <Toggle on={cfg.dance} onClick={() => up({ dance: !cfg.dance })}>Dance</Toggle>
        </div>
        {noKind && <p className="hint">Pick at least one. Strength is used until you do.</p>}
        <div className="chips">
          <Toggle on={cfg.warmup} onClick={() => up({ warmup: !cfg.warmup })}>Warm-up first</Toggle>
          <Toggle on={cfg.stretch} onClick={() => up({ stretch: !cfg.stretch })}>Stretch at the end</Toggle>
        </div>
      </fieldset>

      <fieldset>
        <legend>Body parts</legend>
        <div className="chips">
          {FOCUS.map((f) => (
            <Toggle key={f.v} on={cfg.focus.includes(f.v)} onClick={() => toggleFocus(f.v)}>
              {f.label}
            </Toggle>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend>Tools you have</legend>
        <div className="chips">
          <Toggle on={cfg.dumbbells} onClick={() => up({ dumbbells: !cfg.dumbbells })}>Dumbbells</Toggle>
          <Toggle on={cfg.band} onClick={() => up({ band: !cfg.band })}>Resistance band</Toggle>
          <Toggle on={cfg.lowImpact} onClick={() => up({ lowImpact: !cfg.lowImpact })}>No jumping</Toggle>
        </div>
        <p className="hint">Exercises without tools are always included.</p>
      </fieldset>

      <fieldset>
        <legend>How hard</legend>
        <div className="segmented" role="radiogroup" aria-label="Set difficulty by">
          <button type="button" role="radio" aria-checked={cfg.loadMode === "intensity"} className={cfg.loadMode === "intensity" ? "on" : ""} onClick={() => up({ loadMode: "intensity" })}>
            By intensity
          </button>
          <button type="button" role="radio" aria-checked={cfg.loadMode === "weight"} className={cfg.loadMode === "weight" ? "on" : ""} onClick={() => up({ loadMode: "weight" })}>
            By max weight
          </button>
        </div>
        {cfg.loadMode === "intensity" ? (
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
                <span className="level-hint">{x.hint}</span>
              </button>
            ))}
          </div>
        ) : (
          <label className="weight">
            <span>Heaviest dumbbell (kg, per hand)</span>
            <input
              type="number"
              min={1}
              max={60}
              step={0.5}
              value={cfg.maxWeight}
              onChange={(e) => up({ maxWeight: Math.max(1, Number(e.target.value) || 1) })}
            />
            {!cfg.dumbbells && <span className="hint">Turn on dumbbells above to use this.</span>}
          </label>
        )}
      </fieldset>

      <fieldset>
        <legend>Exercises to skip</legend>
        <div className="exclude">
          <input
            list="exercise-names"
            value={term}
            placeholder="e.g. push-ups or burpee"
            onChange={(e) => setTerm(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addExcluded();
              }
            }}
            aria-label="Exercise to skip"
          />
          <button type="button" className="btn small" onClick={addExcluded}>Skip it</button>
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
                  {t} <small>({matchCount(t)} skipped)</small>
                </span>
                <button type="button" aria-label={`Allow ${t} again`} onClick={() => up({ excluded: cfg.excluded.filter((x) => x !== t) })}>
                  ×
                </button>
              </li>
            ))}
          </ul>
        )}
      </fieldset>
    </form>
  );
}
