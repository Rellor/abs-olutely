"use client";
import { useState } from "react";
import type { Plan } from "@/lib/types";
import { PlanView, Timeline } from "./PlanView";

export function Saved({
  plans,
  onStart,
  onDelete,
  onRename,
}: {
  plans: Plan[];
  onStart: (p: Plan) => void;
  onDelete: (id: string) => void;
  onRename: (id: string, name: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  if (!plans.length) {
    return <p className="empty">No saved workouts yet. Make a workout you like, then tap “Save this workout”.</p>;
  }
  return (
    <ul className="saved">
      {plans.map((p) => (
        <li key={p.id} className="saved-card">
          <input
            className="saved-name"
            value={p.name}
            onChange={(e) => onRename(p.id, e.target.value)}
            aria-label="Workout name"
          />
          <p className="saved-date">Saved {new Date(p.createdAt).toLocaleDateString()}</p>
          <Timeline plan={p} />
          <div className="item-actions">
            <button className="btn primary small" onClick={() => onStart(p)}>Start workout</button>
            <button className="btn small" onClick={() => setOpen(open === p.id ? null : p.id)}>
              {open === p.id ? "Hide exercises" : "See exercises"}
            </button>
            <button className="btn small ghost" onClick={() => confirm("Delete this workout?") && onDelete(p.id)}>Delete</button>
          </div>
          {open === p.id && <PlanView plan={p} readOnly />}
        </li>
      ))}
    </ul>
  );
}
