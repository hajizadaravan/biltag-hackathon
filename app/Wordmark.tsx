import { useEffect, useId, useState } from "react";
import { WORDMARK_OUTLINE, WORDMARK_STROKES, WORDMARK_VIEWBOX } from "./wordmark-paths";
import "./wordmark.css";

// Written once per app launch: the first home view shows the pen, later visits
// show the finished mark.
let written = false;

export function Wordmark() {
  const id = useId().replace(/:/g, "");
  const [writing, setWriting] = useState(() => !written);
  useEffect(() => {
    if (!writing) return;
    written = true;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setWriting(false);
      return;
    }
    const done = window.setTimeout(() => setWriting(false), 2600);
    return () => window.clearTimeout(done);
  }, [writing]);
  return (
    <div className="home-mark" aria-hidden="true">
      <svg
        viewBox={WORDMARK_VIEWBOX}
        focusable="false"
        onAnimationEnd={(e) => e.animationName === "zw-dot" && setWriting(false)}
      >
        {writing && (
          <defs>
            <mask id={id} maskUnits="userSpaceOnUse" x="-40" y="-40" width="1140" height="450">
              {WORDMARK_STROKES.map((s) => (
                <path key={s.id} className={`zw-pen zw-pen-${s.id}`} pathLength={1000} d={s.d} />
              ))}
            </mask>
          </defs>
        )}
        <path fill="currentColor" d={WORDMARK_OUTLINE} mask={writing ? `url(#${id})` : undefined} />
      </svg>
    </div>
  );
}
