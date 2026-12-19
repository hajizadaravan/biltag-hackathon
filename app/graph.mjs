export const identity = (topic) =>
  JSON.stringify([topic.title, topic.quote, !!topic.recall]);

export function similarityCandidates(concepts, current) {
  const linked = new Set([...current.incoming, ...current.outgoing]);
  const candidates = [];
  for (let i = concepts.length - 1; i >= 0 && candidates.length < 128; i--) {
    const concept = concepts[i];
    if (concept !== current && !linked.has(i)) candidates.push(concept.topic);
  }
  return [current.topic, ...candidates.reverse()];
}

export function graph(courses) {
  const indexes = new Map(),
    result = [];
  courses.forEach(({ nodes, attempts }, courseIndex) => {
    const local = new Map(),
      evidence = new Map();
    for (const a of attempts) {
      if (!evidence.has(a.id)) evidence.set(a.id, []);
      evidence.get(a.id).push(a);
    }
    for (const topic of nodes) {
      const key = identity(topic);
      if (!indexes.has(key)) {
        indexes.set(key, result.length);
        result.push({ topic, incoming: [], outgoing: [], entries: [] });
      }
      const index = indexes.get(key);
      local.set(topic.id, index);
      result[index].entries.push({
        topic,
        courseIndex,
        attempts: evidence.get(topic.id) || [],
      });
    }
    for (const topic of nodes) {
      const to = local.get(topic.id);
      for (const id of topic.requires) {
        const from = local.get(id);
        if (
          from === undefined ||
          from === to ||
          result[to].incoming.includes(from)
        )
          continue;
        result[to].incoming.push(from);
        result[from].outgoing.push(to);
      }
    }
  });
  // A resumed older course can contain the latest evidence.
  for (const concept of result) {
    let latest = -Infinity;
    for (const entry of concept.entries) {
      const attempt = entry.attempts.at(-1);
      if (attempt && (attempt.time ?? 0) >= latest) {
        concept.topic = entry.topic;
        latest = attempt.time ?? 0;
      }
    }
  }
  return result;
}
