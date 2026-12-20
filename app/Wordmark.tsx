import { WORDMARK_OUTLINE, WORDMARK_VIEWBOX, Z_MARK, Z_MARK_VIEWBOX } from "./wordmark-paths";

export function Wordmark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={WORDMARK_VIEWBOX} role="img" aria-label="Zehin" focusable="false">
      <path fill="currentColor" d={WORDMARK_OUTLINE} />
    </svg>
  );
}

// Always shown beside the written name, so it stays out of the accessibility tree.
export function ZMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox={Z_MARK_VIEWBOX} aria-hidden="true" focusable="false">
      <path fill="currentColor" d={Z_MARK} />
    </svg>
  );
}
