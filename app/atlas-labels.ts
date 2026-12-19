export type Dot = {
  id: string;
  x: number;
  y: number;
  r: number;
  groupId: string;
  title: string;
  hub?: boolean;
  closed?: boolean;
  caption?: string;
  section?: string;
  mark?: boolean;
};

type Box = { x: number; y: number; w: number; h: number };
type Label = Box & { text: string; caption?: string };
// Screen radius in pixels: lectures 9 to 12, concepts 4 to 6.
export const radius = (dot: Dot, k: number) =>
  dot.hub
    ? Math.min(dot.closed ? 13 : 12, Math.max(9, dot.r * k * 0.5))
    : Math.min(6, Math.max(4, dot.r * k * 0.4));

// All collision checks are in screen pixels. Offsets are local to the dot so
// panning needs no reflow. Prefer compact, balanced lines over clipping names.
export function placeLabels(
  dots: Dot[],
  scale: number,
  priority: string,
  related: Set<string>,
  detail: boolean,
  distant: boolean,
  bounds?: Box,
) {
  const labels = new Map<string, Label>();
  const occupied: Box[] = [];
  const points = dots.map((dot) => ({
    ...dot,
    x: dot.x * scale,
    y: dot.y * scale,
    r: radius(dot, scale),
  }));
  const context = document.createElement("canvas").getContext("2d")!;
  function clear({ x, y, w, h }: Box) {
    if (
      bounds &&
      (x < bounds.x ||
        y < bounds.y ||
        x + w > bounds.x + bounds.w ||
        y + h > bounds.y + bounds.h)
    )
      return false;
    return (
      !occupied.some(
        (b) =>
          x < b.x + b.w + 6 &&
          x + w + 6 > b.x &&
          y < b.y + b.h + 3 &&
          y + h + 3 > b.y,
      ) &&
      !points.some(
        (p) =>
          p.x > x - p.r - 2 &&
          p.x < x + w + p.r + 2 &&
          p.y > y - p.r - 2 &&
          p.y < y + h + p.r + 2,
      )
    );
  }
  const sections = new Set<string>();
  function rank(p: Dot) {
    if (p.id === priority) return 100;
    return (related.has(p.id) ? 60 : p.hub ? 30 : 0) + p.r;
  }
  points.sort((a, b) => rank(b) - rank(a));
  for (const dot of points) {
    const { id, x, y, r, hub, title } = dot;
    const key = dot.section ?? dot.groupId;
    if (
      !hub &&
      id !== priority &&
      !related.has(id) &&
      (related.size ||
        distant ||
        scale < 0.58 ||
        (scale < 0.9 && sections.has(key)))
    )
      continue;
    const caption = detail || dot.closed ? dot.caption : undefined;
    context.font = "400 12px Inter, sans-serif";
    const captionWidth = caption ? context.measureText(caption).width : 0;
    context.font = hub ? "600 13px Inter, sans-serif" : "400 12px Inter, sans-serif";
    // A state icon sits before the first line.
    const icon = dot.mark ? 16 : 0;
    const measure = (line: string, first = true) =>
      context.measureText(line).width + (first ? icon : 0);
    const lines = [{ text: title, width: measure(title), count: 1 }];
    const words = title.split(/\s+/);
    if (words.length > 1) {
      const breaks = words.slice(1).map((_, i) => {
        const left = words.slice(0, i + 1).join(" "),
          right = words.slice(i + 1).join(" ");
        return {
          text: left + "\n" + right,
          width: Math.max(measure(left), measure(right, false)),
          count: 2,
        };
      });
      lines.push(breaks.sort((a, b) => a.width - b.width)[0]);
      if (lines[0].width > 185) lines.reverse();
    }
    // A short first pass keeps names attached to their own dots. Busy hubs
    // and the selected concept may use the next free gap in the cluster.
    const reach = hub || id === priority ? 88 : related.has(id) ? 48 : 12;
    for (let step = 0; step <= reach && !labels.has(id); step += 8) {
      for (const { text, width, count } of lines) {
        const w = Math.ceil(Math.max(width, captionWidth)) + 6;
        const h = (hub ? 18 : 16) * count + (caption ? 16 : 0);
        const gap = r + 5 + step;
        const offsets = [
          [-w / 2, gap],
          [-w / 2, -gap - h],
          [gap, -h / 2],
          [-gap - w, -h / 2],
        ];
        for (const fraction of [0.375, 0.625, 0.25, 0.75, 0.125, 0.875, 0, 1]) {
          offsets.push([-w * fraction, gap], [-w * fraction, -gap - h]);
        }
        for (const lift of [2, 6, 10]) {
          offsets.push(
            [gap, -h - lift],
            [-gap - w, -h - lift],
            [gap, lift],
            [-gap - w, lift],
          );
        }
        const offset = offsets.find(([dx, dy]) =>
          clear({ x: x + dx, y: y + dy, w, h }),
        );
        if (!offset) continue;
        const [dx, dy] = offset;
        occupied.push({ x: x + dx, y: y + dy, w, h });
        labels.set(id, { x: dx, y: dy, w, h, text, caption });
        if (!hub) sections.add(key);
        break;
      }
    }
  }
  return labels;
}
