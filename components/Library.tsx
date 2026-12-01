"use client";
import { useMemo, useState } from "react";
import { CATEGORY_LABEL, EXERCISES } from "@/lib/exercises";
import type { Category } from "@/lib/types";
import { HowTo } from "./HowTo";
import { Motion } from "./Motion";

const CATS = Object.keys(CATEGORY_LABEL) as Category[];

export function Library() {
  const [cat, setCat] = useState<Category | "all">("all");
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = useMemo(
    () => EXERCISES.filter((x) => (cat === "all" || x.category === cat) && x.name.toLowerCase().includes(q.toLowerCase())),
    [cat, q]
  );
  return (
    <div className="library">
      <input className="search" placeholder="Search exercises" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search exercises" />
      <div className="chips">
        <button className={`chip ${cat === "all" ? "on" : ""}`} onClick={() => setCat("all")}>All {EXERCISES.length}</button>
        {CATS.map((c) => (
          <button key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{CATEGORY_LABEL[c]}</button>
        ))}
      </div>
      <ul className="lib-list">
        {list.map((x) => (
          <li key={x.id} className="item" data-cat={x.category}>
            <button className="item-head" aria-expanded={open === x.id} onClick={() => setOpen(open === x.id ? null : x.id)}>
              <span className="thumb"><Motion id={x.id} frame={0} /></span>
              <span className="item-name">{x.name}</span>
              <span className="item-rx">{x.parts.join(", ")}</span>
            </button>
            {open === x.id && <div className="item-body"><HowTo ex={x} /></div>}
          </li>
        ))}
      </ul>
    </div>
  );
}
