import {
  forceSimulation,
  forceX,
  forceY,
  forceCollide,
  forceManyBody,
  forceLink,
} from "d3-force";
import { roadmapLayout } from "./atlas-roadmap.mjs";
export { nodeHeight, nodeWidth } from "./atlas-roadmap.mjs";

// Paths also drive the breadcrumb, tree and search. Stop at malformed parent
// links so a source with an orphan or cycle still has reachable concepts.
export function groupPath(groups, parentId) {
  const path = [],
    seen = new Set();
  while (groups.has(parentId) && !seen.has(parentId)) {
    seen.add(parentId);
    const group = groups.get(parentId);
    path.unshift(group);
    parentId = group.parentId;
  }
  return path;
}

// Include the full chain in each direction without pulling in every sibling.
export function routeFocus(nodes, id) {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const children = new Map(nodes.map((n) => [n.id, []]));
  for (const n of nodes)
    for (const r of n.requires) children.get(r)?.push(n.id);
  const ancestors = new Set([id]),
    successors = new Set([id]);
  for (const key of ancestors)
    for (const r of byId.get(key)?.requires ?? [])
      if (byId.has(r)) ancestors.add(r);
  for (const key of successors)
    for (const r of children.get(key) ?? []) successors.add(r);
  return new Set([...ancestors, ...successors]);
}

// Prefer a distinctive source clause over a course prefix or generic introduction.
// The unabridged heading remains available for the outline and tooltips.
function lectureLabel(title) {
  const heading = title
    .replace(
      /^(?:(?:m[üu]hazirə|lecture|chapter|dərs|ders)\s*)?\d+(?:\.\d+)*[.:)\s-]+/iu,
      "",
    )
    .replace(/^(?:MT-in|Multimediyanın)\s+/iu, "")
    .trim();
  const clauses = heading.split(/[.:,;]\s+/).filter(Boolean);
  let phrase =
    clauses.find(
      (s) => !/(?:məqsədi|proqram (?:vəsaitləri|vasitələri))$/iu.test(s),
    ) ||
    clauses[0] ||
    title;
  const pair = heading.match(/^(\S+) mühiti\. (\S+)\s/iu);
  if (pair) phrase = pair[1] + " və " + pair[2].toLocaleLowerCase("az");
  if (phrase.length > 30) {
    phrase = phrase
      .replace(/\s+(?:sistemi\S*|ilə işləmək)\s+.+$/iu, "")
      .replace(/(\S+) təminatının\s+.+$/iu, (_, kind) =>
        kind === "texniki" ? "texniki təminat" : kind + " təminatı",
      )
      .replace(/^.+?\s+(?:\S+larının|\S+lərinin)\s+əsas\s+/iu, "əsas ")
      .replace(/lərinin\s+/u, "lərin ");
  }
  if (phrase.length > 30) phrase = phrase.split(/\s+və\s+/iu)[0];
  if (phrase.length > 30)
    phrase = phrase.slice(0, 30).replace(/\s+\S*$/, "") + "…";
  return phrase.charAt(0).toLocaleUpperCase("az") + phrase.slice(1);
}

function relations(nodes, edges, membership) {
  const links = new Map();
  const add = (from, to, type) => {
    if (from === to || !membership.has(from) || !membership.has(to)) return;
    if (type !== "requires" && type !== "relatedTo" && type !== "applies")
      return;
    links.set(JSON.stringify([from, to, type]), { from, to, type });
  };
  for (const edge of edges) add(edge.from, edge.to, edge.type);
  for (const n of nodes) {
    for (const id of n.requires ?? []) add(id, n.id, "requires");
    for (const id of n.relatedTo ?? []) add(n.id, id, "relatedTo");
    for (const id of n.applies ?? []) add(n.id, id, "applies");
  }
  return [...links.values()];
}

export function atlasLayout(
  nodes,
  groups,
  roadmap,
  folded = new Set(),
  aspect = 1.75,
  edges = [],
) {
  if (!nodes.length)
    return {
      width: 0,
      height: 0,
      positions: new Map(),
      clusters: [],
      arrows: [],
    };
  aspect = Math.max(0.5, Math.min(2.5, aspect || 1.75));
  const membership = new Map(),
    buckets = new Map();
  for (const node of nodes) {
    const root = groupPath(groups, node.parentId)[0];
    const id = root?.id ?? node.parentId ?? "";
    if (!buckets.has(id)) {
      const title = root?.title || node.title || id;
      buckets.set(id, { id, title, ids: [], closed: folded.has(id) });
    }
    buckets.get(id).ids.push(node.id);
    membership.set(node.id, id);
  }
  const links = relations(nodes, edges, membership);
  if (roadmap) {
    const primary = new Map();
    for (const n of nodes) {
      const id = (n.requires ?? []).find(
        (r) => r !== n.id && membership.has(r),
      );
      if (id) primary.set(n.id, id);
    }
    return roadmapLayout(membership, links, aspect, primary);
  }
  const clusters = Array.from(buckets.values(), (c) => ({
    ...c,
    label: lectureLabel(c.title),
    r: 16 + Math.min(12, Math.sqrt(c.ids.length) * 2.4),
  }));
  return network(nodes, membership, clusters, links, aspect);
}

const goldenAngle = Math.PI * (3 - Math.sqrt(5));

function seed(i, radius, aspect) {
  const angle = i * goldenAngle;
  return {
    x: radius * Math.cos(angle) * Math.sqrt(aspect),
    y: (radius * Math.sin(angle)) / Math.sqrt(aspect),
  };
}

// Settle the lectures first. A large lecture needs more room, while links
// between lectures should gently draw their centres towards one another.
function hubsFor(clusters, links, membership, aspect) {
  const hubs = new Map(
    clusters.map((c, i) => [
      c.id,
      {
        ...seed(i, 175 * Math.sqrt(i), aspect),
        id: c.id,
        r: c.r,
        space: c.closed ? 84 : 66 + Math.sqrt(c.ids.length) * 26,
      },
    ]),
  );
  const ties = [];
  for (const { from, to } of links) {
    const source = hubs.get(membership.get(from)),
      target = hubs.get(membership.get(to));
    if (source !== target) ties.push({ source, target });
  }
  const points = [...hubs.values()];
  forceSimulation(points)
    .stop()
    .force(
      "ties",
      forceLink(ties)
        .distance((d) => d.source.space + d.target.space)
        .strength(0.09),
    )
    .force("x", forceX().strength(0.07 / aspect))
    .force("y", forceY().strength(0.07 * aspect))
    .force("space", forceCollide((d) => d.space).iterations(3))
    .tick(100);
  for (const h of points) {
    h.fx = h.x;
    h.fy = h.y;
  }
  return hubs;
}

function network(nodes, membership, clusters, links, aspect) {
  const hubs = hubsFor(clusters, links, membership, aspect);
  const visible = new Set(
    clusters.filter((c) => !c.closed).flatMap((c) => c.ids),
  );
  const degree = new Map();
  const edges = links.filter((e) => visible.has(e.from) && visible.has(e.to));
  for (const edge of edges) {
    for (const id of [edge.from, edge.to])
      degree.set(id, (degree.get(id) || 0) + 1);
  }
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const points = new Map(hubs);
  for (const c of clusters) {
    if (c.closed) continue;
    const hub = hubs.get(c.id);
    c.ids.forEach((id, i) => {
      const { x, y } = seed(i + points.size * 0.2, 48 * Math.sqrt(i + 1), 1);
      const importance = Math.max(0, Number(byId.get(id).importance) || 0);
      const r =
        6 + Math.min(9, 2.1 * Math.sqrt((degree.get(id) || 0) + importance));
      points.set(id, { id, hub, x: hub.x + x, y: hub.y + y, r });
      edges.push({ from: c.id, to: id, type: "contains" });
    });
  }
  const springs = edges.map(({ from, to, type }) => ({
    source: points.get(from),
    target: points.get(to),
    type,
  }));
  const bodies = [...points.values()];
  forceSimulation(bodies)
    .stop()
    .force(
      "springs",
      forceLink(springs)
        .distance((d) =>
          d.type === "contains"
            ? d.source.space * 0.6
            : d.source.hub === d.target.hub
              ? 64
              : 165,
        )
        .strength((d) =>
          d.type === "contains"
            ? 0.18
            : d.source.hub === d.target.hub
              ? 0.36
              : 0.024,
        ),
    )
    .force("charge", forceManyBody().strength(-185).distanceMax(200))
    .force("x", forceX((d) => d.hub?.x || 0).strength(0.065))
    .force("y", forceY((d) => d.hub?.y || 0).strength(0.065))
    .force("space", forceCollide((d) => d.r + (d.hub ? 16 : 30)).iterations(2))
    .alphaDecay(0.05)
    .tick(94);

  // Expand only the short dimension. Radii and collision distances stay intact
  // and a small focus view never stretches into a single long strip.
  const spread = (axis) =>
    Math.max(...bodies.map((p) => p[axis])) -
    Math.min(...bodies.map((p) => p[axis]));
  const ratio = (spread("x") + 80) / (spread("y") + 80);
  const stretch = Math.max(1 / 1.45, Math.min(1.45, aspect / ratio));
  for (const p of bodies) {
    p.x *= Math.max(1, stretch);
    p.y *= Math.max(1, 1 / stretch);
  }
  const left = Math.min(...bodies.map((p) => p.x - p.r)) - 30;
  const top = Math.min(...bodies.map((p) => p.y - p.r)) - 30;
  const width = Math.max(...bodies.map((p) => p.x + p.r)) - left + 30;
  const height = Math.max(...bodies.map((p) => p.y + p.r)) - top + 30;
  const positions = new Map();
  for (const p of bodies) {
    p.x -= left;
    p.y -= top;
    if (p.hub)
      positions.set(p.id, { x: p.x, y: p.y, r: p.r, groupId: p.hub.id });
  }
  for (const c of clusters) {
    c.x = hubs.get(c.id).x;
    c.y = hubs.get(c.id).y;
  }
  const arrows = edges.map((e) => ({
    ...e,
    path: curve(points.get(e.from), points.get(e.to)),
  }));
  return { width, height, positions, clusters, arrows };
}

export function curve(a, b, clearance = 2) {
  const length = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const dx = (b.x - a.x) / length,
    dy = (b.y - a.y) / length;
  const bend = Math.min(25, length * 0.065);
  return `M ${a.x + dx * a.r} ${a.y + dy * a.r} Q ${(a.x + b.x) / 2 - dy * bend} ${(a.y + b.y) / 2 + dx * bend} ${b.x - dx * (b.r + clearance)} ${b.y - dy * (b.r + clearance)}`;
}
