import { CATEGORY_LABEL, videoLink } from "@/lib/exercises";
import type { Exercise } from "@/lib/types";
import { Motion, Tools } from "./Motion";

export function HowTo({ ex }: { ex: Exercise }) {
  return (
    <div className="howto">
      <div className="howto-fig"><Motion id={ex.id} /></div>
      <Tools id={ex.id} />
      <ol>
        {ex.steps.map((s, i) => (
          <li key={i}>{s}</li>
        ))}
      </ol>
      <p className="tip">
        <strong>Tip:</strong> {ex.tip}
      </p>
      {ex.anchor && <p className="tip">Needs an anchor point, like a door anchor or a sturdy post.</p>}
      <p className="meta">
        {CATEGORY_LABEL[ex.category]}, works {ex.parts.join(", ")}
        {ex.perSide ? ", do both sides" : ""}
        {ex.highImpact ? ", includes jumping" : ""}
      </p>
      <a className="video" href={videoLink(ex.name)} target="_blank" rel="noreferrer">
        Watch a video demo
      </a>
    </div>
  );
}
