import dagre from "@dagrejs/dagre";

export const nodeWidth = 188;
export const nodeHeight = 40;
const columnGap = 16;
// Primary links outweigh additional prerequisites, so dagre keeps a parent's
// children together right below it and gives the longer lanes to the rest.
const primaryWeight = 8;

function component(graph, ids, rowGap, parent) {
  if (ids.length === 1)
    return {
      width: nodeWidth,
      height: nodeHeight,
      points: [{ id: ids[0], x: nodeWidth / 2, y: nodeHeight / 2 }],
      edges: [],
    };
  const part = new dagre.graphlib.Graph()
    .setGraph({
      rankdir: "TB",
      nodesep: columnGap,
      ranksep: rowGap,
      edgesep: 18,
    })
    .setDefaultEdgeLabel(() => ({}));
  for (const id of ids)
    part.setNode(id, { width: nodeWidth, height: nodeHeight });
  for (const id of ids)
    for (const child of graph.successors(id))
      part.setEdge(id, child, {
        weight: parent.get(child) === id ? primaryWeight : 1,
      });
  dagre.layout(part);
  return {
    ...part.graph(),
    points: ids.map((id) => ({ id, ...part.node(id) })),
    edges: part.edges().map((edge) => ({
      from: edge.v,
      to: edge.w,
      via: part.edge(edge).points,
    })),
  };
}

// Keep each dependency tree intact. Place similarly tall trees together and
// use space beside them for smaller components before opening another band.
function bands(parts, aspect, rowGap) {
  parts.sort((a, b) => b.height - a.height || b.width - a.width);
  const area = parts.reduce(
    (sum, p) => sum + (p.width + columnGap) * (p.height + rowGap),
    0,
  );
  const target = Math.sqrt(area * aspect);
  let best;
  for (let factor = 0.8; factor <= 1.4; factor += 0.05) {
    const limit = Math.max(target * factor, ...parts.map((p) => p.width));
    const rows = [];
    for (const p of parts) {
      let row = rows.find((r) => r.width + columnGap + p.width <= limit);
      if (!row) {
        row = { width: 0, height: p.height, parts: [] };
        rows.push(row);
      }
      row.width += (row.parts.length ? columnGap : 0) + p.width;
      row.parts.push(p);
    }
    const width = Math.max(...rows.map((r) => r.width));
    const height = rows.reduce((sum, r) => sum + r.height + rowGap, -rowGap);
    const score =
      Math.max(width / aspect, height) +
      0.12 * Math.min(width / aspect, height);
    if (!best || score < best.score) best = { rows, width, height, score };
  }
  return best;
}

const round = (v) => Math.round(v * 100) / 100;

// Dagre allocates a lane through each intermediate rank. Keep the connector
// vertical there and bend it only in the empty gap between rows. A lower pull
// turns the flat S into a diagonal sweep that crosses a bus instead of
// running along it.
function connector(a, b, via, left, top, clearance = 3, pull = 0.5) {
  let x = a.x,
    y = a.y + nodeHeight / 2;
  let path = `M ${x} ${y}`;
  const bend = (endX, endY) => {
    const c1 = y + (endY - y) * pull,
      c2 = endY - (endY - y) * pull;
    path += ` C ${x} ${round(c1)} ${endX} ${round(c2)} ${endX} ${endY}`;
    x = endX;
    y = endY;
  };
  for (let i = 2; i < via.length - 1; i += 2) {
    bend(via[i].x + left, via[i].y + top - nodeHeight / 2);
    y += nodeHeight;
    path += ` V ${y}`;
  }
  bend(b.x, b.y - nodeHeight / 2 - clearance);
  return path;
}

// Elbows bend with this radius. A run shorter than two corners goes straight
// into the node instead, slightly off its center, rather than as a tiny jog.
const corner = 8;

function rounded(raw) {
  const unique = raw.filter(
    (p, i) => !i || p[0] !== raw[i - 1][0] || p[1] !== raw[i - 1][1],
  );
  const pts = unique.filter((p, i) => {
    if (!i || i === unique.length - 1) return true;
    const a = unique[i - 1],
      b = unique[i + 1];
    return !(
      (a[0] === p[0] && p[0] === b[0]) ||
      (a[1] === p[1] && p[1] === b[1])
    );
  });
  let out = "M " + round(pts[0][0]) + " " + round(pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i - 1],
      [bx, by] = pts[i],
      [cx, cy] = pts[i + 1];
    const r = Math.min(
      corner,
      Math.hypot(bx - ax, by - ay) / 2,
      Math.hypot(cx - bx, cy - by) / 2,
    );
    const ux = Math.sign(bx - ax),
      uy = Math.sign(by - ay),
      vx = Math.sign(cx - bx),
      vy = Math.sign(cy - by);
    out +=
      " L " +
      round(bx - ux * r) +
      " " +
      round(by - uy * r) +
      " Q " +
      round(bx) +
      " " +
      round(by) +
      " " +
      round(bx + vx * r) +
      " " +
      round(by + vy * r);
  }
  const last = pts[pts.length - 1];
  return out + " L " + round(last[0]) + " " + round(last[1]);
}

// Stack the horizontal runs that share one gap between rows. Runs that overlap
// get their own heights. A run sits above another when its drop from the row
// above lands inside the other run, or when the other run drops to the row
// below from inside it; that order keeps every drop clear of foreign runs.
function stack(runs) {
  const inside = (x, run) => x >= run.min - 1 && x <= run.max + 1;
  const overlap = (a, b) =>
    a.min < b.max + 2 * corner && b.min < a.max + 2 * corner;
  const above = (b, a) =>
    [...b.sources].some((x) => inside(x, a)) ||
    [...a.drops].some((x) => inside(x, b));
  const rest = [...runs].sort((a, b) => a.min - b.min || a.max - b.max);
  const order = [];
  while (rest.length) {
    const free = rest.findIndex(
      (a) => !rest.some((b) => b !== a && overlap(a, b) && above(b, a)),
    );
    order.push(...rest.splice(Math.max(0, free), 1));
  }
  let count = 0;
  order.forEach((a, i) => {
    a.level =
      1 +
      Math.max(
        -1,
        ...order
          .slice(0, i)
          .filter((b) => overlap(a, b))
          .map((b) => b.level),
      );
    count = Math.max(count, a.level + 1);
  });
  return count;
}

// Draw each prerequisite tree with its primary links: a parent drops from its
// bottom edge to a run of its own, the run spans only its children, and a drop
// enters each child from above. Long links keep dagre's lane through the rows
// they pass. Additional prerequisites follow the same lanes as smooth curves
// from the parent's stem to the child's stem.
function routes(edges, at, left, top) {
  const half = nodeHeight / 2;
  const lanes = edges
    .filter((e) => e.primary)
    .map((e) => {
      const xs = [at(e.from).x],
        ys = [at(e.from).y];
      for (let i = 2; i < e.via.length - 1; i += 2) {
        xs.push(e.via[i].x + left);
        ys.push(e.via[i].y + top);
      }
      xs.push(at(e.to).x);
      ys.push(at(e.to).y);
      const n = xs.length - 1;
      if (Math.abs(xs[n] - xs[n - 1]) < 2 * corner) xs[n] = xs[n - 1];
      return { edge: e, xs, ys, keys: [] };
    });
  const single = new Map();
  for (const lane of lanes)
    single.set(lane.edge.from, single.has(lane.edge.from) ? null : lane);
  for (const lane of single.values())
    if (lane && Math.abs(lane.xs[1] - lane.xs[0]) < 2 * corner)
      lane.xs[0] = lane.xs[1];

  // Runs are keyed by the row above their gap: a parent's first run is
  // shared by all its children, later runs belong to one long link.
  const gaps = new Map();
  for (const lane of lanes)
    for (let i = 0; i + 1 < lane.xs.length; i++) {
      const row = lane.ys[i];
      const key = i
        ? lane.edge.from + ">" + lane.edge.to + ":" + i
        : lane.edge.from;
      if (!gaps.has(row))
        gaps.set(row, { below: lane.ys[i + 1], runs: new Map() });
      const { runs } = gaps.get(row);
      if (!runs.has(key))
        runs.set(key, { sources: new Set(), drops: new Set() });
      runs.get(key).sources.add(lane.xs[i]);
      runs.get(key).drops.add(lane.xs[i + 1]);
      lane.keys.push(key);
    }
  const height = new Map();
  for (const [row, { below, runs }] of gaps) {
    const list = [...runs.values()].filter((run) => {
      const xs = [...run.sources, ...run.drops];
      run.min = Math.min(...xs);
      run.max = Math.max(...xs);
      return run.max > run.min;
    });
    const count = stack(list);
    const span = below - row - nodeHeight;
    for (const [key, run] of runs)
      if (run.max > run.min)
        height.set(
          row + ":" + key,
          row + half + ((run.level + 1) * span) / (count + 1),
        );
  }

  const stemOut = new Map(),
    stemIn = new Map(),
    drawn = new Map();
  for (const { edge, xs, ys, keys } of lanes) {
    const pts = [[xs[0], ys[0] + half]];
    for (let i = 0; i + 1 < xs.length; i++) {
      const y = height.get(ys[i] + ":" + keys[i]);
      if (y !== undefined) pts.push([xs[i], y], [xs[i + 1], y]);
      pts.push([xs[i + 1], ys[i + 1] - half]);
      if (i + 2 < xs.length) pts.push([xs[i + 1], ys[i + 1] + half]);
    }
    stemOut.set(edge.from, xs[0]);
    stemIn.set(edge.to, xs[xs.length - 1]);
    drawn.set(edge, rounded(pts));
  }
  for (const edge of edges)
    if (!edge.primary) {
      const a = at(edge.from),
        b = at(edge.to);
      drawn.set(
        edge,
        connector(
          { x: stemOut.get(edge.from) ?? a.x, y: a.y },
          { x: stemIn.get(edge.to) ?? b.x, y: b.y },
          edge.via,
          left,
          top,
          0,
          0.3,
        ),
      );
    }
  return drawn;
}

// Each concept keeps one primary parent: its first listed prerequisite in
// view, otherwise its first incoming link. Other prerequisites stay secondary.
export function roadmapLayout(membership, links, aspect, primary = new Map()) {
  const positions = new Map(),
    arrows = [];
  const rowGap = 72;
  const graph = new dagre.graphlib.Graph();
  const parent = new Map();
  for (const id of membership.keys()) graph.setNode(id);
  for (const { from, to, type } of links)
    if (type === "requires") {
      graph.setEdge(from, to);
      if (!parent.has(to)) parent.set(to, primary.get(to) ?? from);
    }
  const parts = dagre.graphlib.alg
    .components(graph)
    .map((ids) => component(graph, ids, rowGap, parent));
  const { rows, width, height } = bands(parts, aspect, rowGap);
  let top = 0;
  for (const row of rows) {
    let left = (width - row.width) / 2;
    for (const p of row.parts) {
      for (const { id, x, y } of p.points)
        positions.set(id, {
          x: left + x,
          y: top + y,
          r: nodeHeight / 2,
          groupId: membership.get(id),
        });
      const edges = p.edges.map((e) => ({
        ...e,
        primary: parent.get(e.to) === e.from,
      }));
      const drawn = routes(edges, (id) => positions.get(id), left, top);
      for (const edge of edges) {
        const { from, to, via, primary } = edge;
        arrows.push({
          from,
          to,
          type: "requires",
          primary,
          path: connector(
            positions.get(from),
            positions.get(to),
            via,
            left,
            top,
          ),
          route: drawn.get(edge),
        });
      }
      left += p.width + columnGap;
    }
    top += row.height + rowGap;
  }
  return { width, height, positions, arrows, clusters: [] };
}
