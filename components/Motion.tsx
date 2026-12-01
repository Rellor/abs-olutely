"use client";
import { useEffect, useState } from "react";
import { MOTIONS, line, shapesFor, solve, toolsFor, type Frame, type Shape } from "@/lib/motion";

type Part = (f: Frame) => string;
const PARTS: { key: string; w: number; faint?: boolean; d: Part }[] = [
  { key: "armF", w: 5.5, faint: true, d: (f) => line(f.armF) },
  { key: "legF", w: 6.5, faint: true, d: (f) => line(f.legF) },
  { key: "torso", w: 8, d: (f) => line(f.torso) },
  { key: "legN", w: 6.5, d: (f) => line(f.legN) },
  { key: "armN", w: 5.5, d: (f) => line(f.armN) },
];

const f1 = (n: number) => (Math.round(n * 10) / 10).toString();
const seg = (a: [number, number], b: [number, number]) => `M${f1(a[0])} ${f1(a[1])} L${f1(b[0])} ${f1(b[1])}`;
const headD = (f: Frame) => `M${f1(f.head[0])} ${f1(f.head[1])} L${f1(f.head[0])} ${f1(f.head[1] + 0.01)}`;

/** a dumbbell held in a hand: a handle across the forearm direction with a weight plate at each end */
function dumbbell(elbow: [number, number], hand: [number, number]) {
  let ux = hand[0] - elbow[0], uy = hand[1] - elbow[1];
  const n = Math.hypot(ux, uy) || 1;
  ux /= n; uy /= n;
  const px = -uy, py = ux;
  const at = (s: number, t: number): [number, number] => [hand[0] + px * s + ux * t, hand[1] + py * s + uy * t];
  return [seg(at(-8, 0), at(8, 0)), seg(at(-7, -5), at(-7, 5)), seg(at(7, -5), at(7, 5))].join(" ");
}

export function hasMotion(id: string) {
  return !!MOTIONS[id];
}

export function Tools({ id }: { id: string }) {
  const t = toolsFor(id);
  return <p className="tools">{t.length ? <>You need: <strong>{t.join(", ")}</strong></> : "No equipment needed"}</p>;
}

function ShapeEl({ s }: { s: Shape }) {
  const floor = 118;
  switch (s.kind) {
    case "mat":
      return <rect x={s.x - 62} y={floor - 1} width={124} height={5} rx={2.5} className="m-mat" />;
    case "chair":
      return (
        <g className="m-furn">
          <path d={`M${s.x - 18} ${s.y} L${s.x + 18} ${s.y} M${s.x - 15} ${s.y} L${s.x - 15} ${floor} M${s.x + 15} ${s.y} L${s.x + 15} ${floor}`} strokeWidth={4} />
        </g>
      );
    case "bench":
      return (
        <g className="m-furn">
          <path d={`M${s.x - 24} ${s.y} L${s.x + 24} ${s.y} M${s.x - 20} ${s.y} L${s.x - 20} ${floor} M${s.x + 20} ${s.y} L${s.x + 20} ${floor}`} strokeWidth={5} />
        </g>
      );
    case "step":
      return <rect x={s.x - 22} y={s.y} width={44} height={floor - s.y} rx={3} className="m-block" />;
    case "wall":
      return <rect x={s.x} y={s.y} width={9} height={floor - s.y} className="m-block" />;
    case "door":
      return (
        <g className="m-furn">
          <path d={`M${s.x - (s.w ?? 30)} ${s.y} L${s.x - (s.w ?? 30)} ${floor} M${s.x + (s.w ?? 30)} ${s.y} L${s.x + (s.w ?? 30)} ${floor} M${s.x - (s.w ?? 30)} ${s.y} L${s.x + (s.w ?? 30)} ${s.y}`} strokeWidth={4} />
        </g>
      );
  }
}

export function Motion({ id, className, frame }: { id: string; className?: string; frame?: number }) {
  const m = MOTIONS[id];
  const [still, setStill] = useState(false);
  useEffect(() => {
    setStill(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);
  if (!m) return null;

  const all = m.frames.map((p) => solve(m, p));
  const frames = frame === undefined ? all : [all[Math.min(frame, all.length - 1)]];
  const loop = [...frames, frames[0]];
  const n = loop.length;
  const dur = `${m.s ?? 2}s`;
  const keyTimes = loop.map((_, i) => (i / (n - 1)).toFixed(3)).join(";");
  const splines = Array.from({ length: n - 1 }, () => "0.45 0 0.55 1").join(";");
  const animated = !still && frame === undefined && frames.length > 1;
  const anim = (values: string[]) =>
    animated ? (
      <animate attributeName="d" dur={dur} repeatCount="indefinite" values={values.join(";")} keyTimes={keyTimes} calcMode="spline" keySplines={splines} />
    ) : null;

  const shapes = shapesFor(m, all);
  const anchor = m.anchor;

  const propD = (f: Frame): string => {
    switch (m.prop) {
      case "db":
        return `${dumbbell(f.armN[1], f.armN[2])} ${dumbbell(f.armF[1], f.armF[2])}`;
      case "band-h":
        return seg(f.armN[2], f.armF[2]);
      case "band-f":
        return `${seg(f.legN[2], f.armN[2])} ${seg(f.legF[2], f.armF[2])}`;
      case "band-k":
        return seg(f.legN[1], f.legF[1]);
      case "band-l":
        return seg(f.legN[2], f.legF[2]);
      case "band-a":
      case "towel-a":
        return anchor ? `${seg(anchor, f.armN[2])} ${seg(anchor, f.armF[2])}` : "";
      default:
        return "";
    }
  };

  // zoom in on the figure: fit every pose, tools and furniture, and keep the floor at the bottom
  const pts: [number, number][] = [];
  all.forEach((f) => pts.push(f.head, ...f.armN, ...f.armF, ...f.legN, ...f.legF, ...f.torso));
  if (anchor) pts.push(anchor);
  shapes.forEach((s) => {
    if (s.kind === "mat") return;
    pts.push([s.x - (s.kind === "door" ? (s.w ?? 30) : 24), s.y], [s.x + (s.kind === "door" ? (s.w ?? 30) : 24), s.y]);
  });
  const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
  const minX = Math.min(...xs) - 14, maxX = Math.max(...xs) + 14, minY = Math.min(...ys) - 14;
  const bottom = 124;
  const w = Math.max(maxX - minX, ((bottom - minY) * 4) / 3, 96);
  const h = (w * 3) / 4;
  const cx = (minX + maxX) / 2;
  const vb = `${f1(cx - w / 2)} ${f1(bottom - h)} ${f1(w)} ${f1(h)}`;

  const ghosts = animated || frame === undefined ? [0, Math.floor(all.length / 2)].filter((v, i, a) => a.indexOf(v) === i && all.length > 1) : [];
  const first = frames[0];

  return (
    <svg className={`motion ${className ?? ""}`} viewBox={vb} role="img" aria-label={`Animated example of ${id.replace(/-/g, " ")}`}>
      <line x1={-200} x2={400} y1="119" y2="119" className="m-floor" />
      {shapes.map((s, i) => (
        <ShapeEl key={i} s={s} />
      ))}
      {anchor && (anchor[1] < 20 ? <path d={`M${anchor[0] - 14} ${anchor[1]} L${anchor[0] + 14} ${anchor[1]}`} className="m-furn" strokeWidth={4} /> : <rect x={anchor[0] + 2} y={14} width={7} height={105} className="m-block" />)}
      {ghosts.map((gi) => (
        <g key={gi} className="m-ghost">
          {PARTS.map((p) => (
            <path key={p.key} d={p.d(all[gi])} strokeWidth={p.w} />
          ))}
          <path d={headD(all[gi])} strokeWidth={17} />
        </g>
      ))}
      {PARTS.map((p) => (
        <path key={p.key} d={p.d(first)} className={`m-limb${p.faint ? " faint" : ""}`} strokeWidth={p.w}>
          {anim(loop.map(p.d))}
        </path>
      ))}
      <path d={headD(first)} className="m-head" strokeWidth={17}>
        {anim(loop.map(headD))}
      </path>
      {m.prop && (
        <path d={propD(first)} className={m.prop === "db" ? "m-db" : m.prop === "towel-a" ? "m-towel" : "m-band"} strokeWidth={m.prop === "db" ? 3.8 : m.prop === "towel-a" ? 4 : 3}>
          {anim(loop.map(propD))}
        </path>
      )}
    </svg>
  );
}
