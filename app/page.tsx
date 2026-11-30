"use client";
import { useEffect, useState } from "react";
import { Configurator } from "@/components/Configurator";
import { Library } from "@/components/Library";
import { PlanView, Timeline } from "@/components/PlanView";
import { Player } from "@/components/Player";
import { Saved } from "@/components/Saved";
import { EX_BY_ID } from "@/lib/exercises";
import { DEFAULT_CONFIG, generate, swapItem } from "@/lib/generator";
import { loadConfig, loadSaved, storeConfig, storeSaved } from "@/lib/storage";
import type { Config, Plan } from "@/lib/types";

type Tab = "plan" | "saved" | "library";

export default function Home() {
  const [cfg, setCfg] = useState<Config>(DEFAULT_CONFIG);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saved, setSaved] = useState<Plan[]>([]);
  const [tab, setTab] = useState<Tab>("plan");
  const [playing, setPlaying] = useState<Plan | null>(null);
  const [toast, setToast] = useState("");

  useEffect(() => {
    const c = loadConfig(DEFAULT_CONFIG);
    setCfg(c);
    setSaved(loadSaved());
    setPlan(generate(c));
  }, []);

  const updateCfg = (c: Config) => {
    setCfg(c);
    storeConfig(c);
    setPlan(generate(c));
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
    flash("Workout saved");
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
    flash(`${ex.name} won’t be suggested again`);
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
        <h1>Abs-olutely</h1>
        <nav className="tabs" aria-label="Sections">
          {(["plan", "saved", "library"] as Tab[]).map((t) => (
            <button key={t} className={tab === t ? "on" : ""} aria-current={tab === t ? "page" : undefined} onClick={() => setTab(t)}>
              {t === "plan" ? "Plan" : t === "saved" ? `Saved${saved.length ? ` (${saved.length})` : ""}` : "Exercises"}
            </button>
          ))}
        </nav>
      </header>

      {tab === "plan" && (
        <div className="layout">
          <aside className="panel">
            <Configurator cfg={cfg} set={updateCfg} />
          </aside>
          <section className="result" aria-live="polite">
            {plan ? (
              <>
                <h2 className="plan-title">{plan.name}</h2>
                <Timeline plan={plan} />
                <div className="actions">
                  <button className="btn primary" onClick={() => setPlaying(plan)} disabled={!plan.items.length}>Start workout</button>
                  <button className="btn" onClick={save} disabled={!plan.items.length}>Save workout</button>
                  <button className="btn ghost" onClick={() => setPlan(generate(cfg))}>Plan another</button>
                </div>
                <p className="hint">Tap an exercise to see how to do it, or swap it out.</p>
                <PlanView plan={plan} onSwap={(u) => setPlan(swapItem(plan, u, cfg))} onNever={never} />
              </>
            ) : (
              <p className="empty">Planning…</p>
            )}
          </section>
        </div>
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
