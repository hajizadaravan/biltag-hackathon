const padding = 24;
const columnGap = 64;
const rowGap = 20;
export const nodeWidth = 192;
export const nodeHeight = 40;

function reachable(start, neighbors, unseen) {
  const group = [start];
  unseen.delete(start);
  for (let i = 0; i < group.length; i++) {
    for (const neighbor of neighbors(group[i])) {
      if (unseen.delete(neighbor)) group.push(neighbor);
    }
  }
  return group;
}

// Finish each outgoing traversal before assigning its reverse-reachable group.
function stronglyConnected(outgoing, incoming) {
  const unseen = new Set(outgoing.keys());
  const finished = [];
  for (const start of unseen) {
    unseen.delete(start);
    const stack = [{ node: start, next: 0 }];
    while (stack.length) {
      const frame = stack[stack.length - 1];
      if (frame.next === outgoing[frame.node].length) {
        finished.push(stack.pop().node);
        continue;
      }
      const node = outgoing[frame.node][frame.next++];
      if (unseen.delete(node)) stack.push({ node, next: 0 });
    }
  }
  const unassigned = new Set(finished);
  const membership = [];
  const groups = [];
  for (const start of finished.reverse()) {
    if (!unassigned.has(start)) continue;
    const group = reachable(start, (i) => incoming[i], unassigned);
    for (const i of group) membership[i] = groups.length;
    groups.push(group);
  }
  return { groups, membership };
}

export function layoutDependencies(concepts) {
  const outgoing = concepts.map(() => []);
  const incoming = concepts.map(() => []);
  const edges = [];
  for (const [to, concept] of concepts.entries()) {
    for (const from of new Set(concept.incoming)) {
      if (!Number.isInteger(from) || from === to || !concepts[from]) continue;
      outgoing[from].push(to);
      incoming[to].push(from);
      edges.push({ from, to });
    }
  }
  const { groups, membership } = stronglyConnected(outgoing, incoming);
  const groupEdges = groups.map(() => new Set());
  const indegree = groups.map(() => 0);
  const ranks = groups.map(() => 0);
  for (const { from, to } of edges) {
    const source = membership[from];
    const target = membership[to];
    if (source === target || groupEdges[source].has(target)) continue;
    groupEdges[source].add(target);
    indegree[target]++;
  }
  const queue = indegree.flatMap((count, i) => (count === 0 ? [i] : []));
  for (const source of queue) {
    for (const target of groupEdges[source]) {
      ranks[target] = Math.max(ranks[target], ranks[source] + 1);
      if (--indegree[target] === 0) queue.push(target);
    }
  }

  let width = 2 * padding;
  let top = padding;
  const nodes = [];
  const unseen = new Set(concepts.keys());
  for (const start of unseen) {
    const component = reachable(
      start,
      (i) => [...incoming[i], ...outgoing[i]],
      unseen,
    );
    const columns = [];
    for (const i of component.sort((a, b) => a - b)) {
      const rank = ranks[membership[i]];
      (columns[rank] ??= []).push(i);
    }
    const maxRows = Math.max(...columns.map((column) => column.length));
    for (const [columnIndex, column] of columns.entries()) {
      const x = padding + columnIndex * (nodeWidth + columnGap);
      const offset = ((maxRows - column.length) * (nodeHeight + rowGap)) / 2;
      width = Math.max(
        width,
        x +
          nodeWidth +
          padding +
          (column.some((i) => groups[membership[i]].length > 1) ? 50 : 0),
      );
      for (const [row, i] of column.entries()) {
        nodes[i] = { x, y: top + offset + row * (nodeHeight + rowGap), top };
      }
    }
    top += maxRows * (nodeHeight + rowGap) + rowGap;
  }
  return {
    nodes,
    edges: edges.map(({ from, to }) => ({
      from,
      to,
      path: edgePath(nodes[from], nodes[to]),
    })),
    width,
    height: nodes.length ? top + padding - 2 * rowGap : 2 * padding,
  };
}

function edgePath(source, target) {
  const startX = source.x + nodeWidth;
  const startY = source.y + nodeHeight / 2;
  const endY = target.y + nodeHeight / 2;
  if (source.x === target.x) {
    const endX = target.x + nodeWidth + 5;
    const bendX = startX + (startY < endY ? 42 : 58);
    return `M ${startX} ${startY} C ${bendX} ${startY}, ${bendX} ${endY}, ${endX} ${endY}`;
  }
  const endX = target.x - 5;
  if (target.x - source.x > nodeWidth + columnGap) {
    const lane = source.top - 12;
    return `M ${startX} ${startY} C ${startX + 24} ${startY}, ${startX + 26} ${startY - 10}, ${startX + 26} ${startY - 24} L ${startX + 26} ${lane + 12} Q ${startX + 26} ${lane}, ${startX + 38} ${lane} L ${endX - 38} ${lane} Q ${endX - 26} ${lane}, ${endX - 26} ${lane + 12} L ${endX - 26} ${endY - 24} C ${endX - 26} ${endY - 10}, ${endX - 24} ${endY}, ${endX} ${endY}`;
  }
  const bend = (endX - startX) / 2;
  return `M ${startX} ${startY} C ${startX + bend} ${startY}, ${endX - bend} ${endY}, ${endX} ${endY}`;
}
