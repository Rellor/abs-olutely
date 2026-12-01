"use client";
import { useEffect, useState } from "react";
import { Configurator, FOCUS, INTENSITY } from "@/components/Configurator";
import { Library } from "@/components/Library";
import { PlanView, Timeline } from "@/components/PlanView";
import { Player } from "@/components/Player";
import { Saved } from "@/components/Saved";
import { EX_BY_ID } from "@/lib/exercises";
import { DEFAULT_CONFIG, generate, swapItem } from "@/lib/generator";
import { loadConfig, loadSaved, storeConfig, storeSaved } from "@/lib/storage";
import type { Config, Plan } from "@/lib/types";

type Tab = "plan" | "saved" | "library";
type View = "build" | "workout";

export default function Home() {
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saved, setSaved] = useState<Plan[]>([]);
  const [tab, setTab] = useState<Tab>("plan");
  const [view, setView] = useState<View>("build");
  const [playing, setPlaying] = useState<Plan | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const c = loadConfig(DEFAULT_CONFIG);
    setCfg(c);
    setSaved(loadSaved());
  }, []);

  const updateCfg = (c: Config) => {
    setCfg(c);
    storeConfig(c);
  };

  const make = () => {
    setPlan(generate(cfg));
    setView("workout");
    window.scrollTo({ top: 0 });
  };

  const summary = () => {
    const parts = [`${cfg.minutes} min`];
    parts.push(cfg.focus.map((f) => FOCUS.find((x) => x.v === f)?.label ?? f).join(", "));
    parts.push(cfg.loadMode === "weight" ? `up to ${cfg.maxWeight} kg` : INTENSITY.find((x) => x.v === cfg.intensity)?.label ?? "");
    return parts.join(" · ");
  };

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 2200);
  };

  const save = () => {
    if (!plan) return;
    const copy: Plan = { ...plan, id: Math.random().toString(36).slice(2), createdAt: Date.now() };
    const next = [copy, ...saved];
    setSaved(next);
    storeSaved(next);
    flash("Saved. Find it under Saved.");
  };

  const never = (uid: string) => {
    if (!plan) return;
    const item = plan.items.find((x) => x.uid === uid);
    const ex = item && EX_BY_ID[item.exId];
    if (!ex) return;
    const c = { ...cfg, excluded: [...cfg.excluded, ex.name] };
    setCfg(c);
    storeConfig(c);
    setPlan(swapItem(plan, uid, c));
    flash(`${ex.name} won’t be shown again`);
  };

  const updateSaved = (next: Plan[]) => {
    setSaved(next);
    storeSaved(next);
  };

  if (playing) {
    return (
      <main className="shell">
        <Player plan={playing} onClose={() => setPlaying(null)} />
      </main>
    );
  }

  return (
    <main className="shell">
      <header className="top">
        <div>
          <h1>Abs-olutely</h1>
          <p className="tagline">Tell us what you want. Get a workout.</p>
        </div>
        <nav className="tabs" aria-label="Sections">
          {(["plan", "saved", "library"] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {t === "plan" ? "New workout" : t === "saved" ? `Saved${saved.length ? ` (${saved.length})` : ""}` : "Exercises"}
            </button>
          ))}
        </nav>
      </header>

      {tab === "plan" && view === "build" && (
        <section className="panel">
          <Configurator cfg={cfg} set={updateCfg} onMake={make} />
        </section>
      )}

      {tab === "plan" && view === "workout" && (
        <section className="result" aria-live="polite">
          <button className="link back" onClick={() => setView("build")}>← Change my answers</button>
          {plan ? (
            <>
              <h2 className="plan-title">{plan.name}</h2>
              <p className="summary">{summary()}</p>
              <div className="actions">
                <button className="btn primary big" onClick={() => setPlaying(plan)} disabled={!plan.items.length}>Start workout</button>
              </div>
              <div className="actions second">
                <button className="btn" onClick={save} disabled={!plan.items.length}>Save this workout</button>
                <button className="btn ghost" onClick={() => setPlan(generate(cfg))}>Give me a different one</button>
              </div>
              <Timeline plan={plan} />
              <p className="hint">Tap an exercise to see how to do it, swap it, or hide it for good.</p>
              <PlanView plan={plan} onSwap={(u) => setPlan(swapItem(plan, u, cfg))} onNever={never} />
            </>
          ) : (
            <p className="empty">Planning…</p>
          )}
        </section>
      )}

      {tab === "saved" && (
        <Saved
          plans={saved}
          onStart={setPlaying}
          onDelete={(id) => updateSaved(saved.filter((p) => p.id !== id))}
          onRename={(id, name) => updateSaved(saved.map((p) => (p.id === id ? { ...p, name } : p)))}
        />
      )}

      {tab === "library" && <Library />}

      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}
