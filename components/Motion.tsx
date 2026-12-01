"use client";
import { useEffect, useState } from "react";
import { MOTIONS, line, solve, type Frame } from "@/lib/motion";

type Part = (f: Frame) => string;
const PARTS: { key: string; w: number; faint?: boolean; d: Part }[] = [
  { key: "armF", w: 4.5, faint: true, d: (f) => line(f.armF) },
  { key: "legF", w: 5, faint: true, d: (f) => line(f.legF) },
  { key: "torso", w: 6, d: (f) => line(f.torso) },
  { key: "legN", w: 5, d: (f) => line(f.legN) },
  { key: "armN", w: 4.5, d: (f) => line(f.armN) },
];

export function hasMotion(id: string) {
  return !!MOTIONS[id];
}

export function Motion({ id, className, frame }: { id: string; className?: string; frame?: number }) {
  const m = MOTIONS[id];
  const [still, setStill] = useState(false);
  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  if (!m) return null;

  const frames = (frame === undefined ? m.frames : [m.frames[frame]]).map((p) => solve(m, p));
  const loop = [...frames, frames[0]];
  const n = loop.length;
  const dur = `${m.s ?? 2}s`;
  const keyTimes = loop.map((_, i) => (i / (n - 1)).toFixed(3)).join(";");
  const splines = Array.from({ length: n - 1 }, () => "0.45 0 0.55 1").join(";");
  const anim = (values: string[]) =>
    still || frame !== undefined ? null : (
      <animate attributeName="d" dur={dur} repeatCount="indefinite" values={values.join(";")} keyTimes={keyTimes} calcMode="spline" keySplines={splines} />
    );

  const pathFor = (get: Part, f: Frame) => get(f);
  const headD = (f: Frame) => `M${f.head[0].toFixed(1)} ${f.head[1].toFixed(1)} L${f.head[0].toFixed(1)} ${(f.head[1] + 0.01).toFixed(1)}`;
  const hands = (f: Frame): [number, number][] => [f.armN[2], f.armF[2]];
  const propD = (f: Frame): string => {
    if (m.prop === "db") return hands(f).map(([x, y]) => `M${(x - 6).toFixed(1)} ${y.toFixed(1)} L${(x + 6).toFixed(1)} ${y.toFixed(1)}`).join(" ");
    if (m.prop === "band-h") return line([f.armN[2], f.armF[2]]);
    if (m.prop === "band-f") return line([f.legN[2], f.armN[2]]);
    return "";
  };

  const first = frames[0];
  return (
    <svg className={`motion ${className ?? ""}`} viewBox="20 0 160 126" role="img" aria-label={`Animated example of ${id.replace(/-/g, " ")}`}>
      <line x1="22" x2="178" y1="119" y2="119" className="m-floor" />
      {PARTS.map((p) => (
        <path key={p.key} d={pathFor(p.d, first)} className={`m-limb${p.faint ? " faint" : ""}`} strokeWidth={p.w}>
          {anim(loop.map((f) => pathFor(p.d, f)))}
        </path>
      ))}
      <path d={headD(first)} className="m-head" strokeWidth={15}>
        {anim(loop.map(headD))}
      </path>
      {m.prop && (
        <path d={propD(first)} className={m.prop === "db" ? "m-db" : "m-band"} strokeWidth={m.prop === "db" ? 7 : 2}>
          {anim(loop.map(propD))}
        </path>
      )}
    </svg>
  );
}
