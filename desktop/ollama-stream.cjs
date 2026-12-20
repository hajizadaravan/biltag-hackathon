"use strict";

const maxWireBytes = 16 * 1024 * 1024;
const maxRecordLength = 1024 * 1024;
const maxTitleLength = 160;

function trackTitles(onProgress, language) {
  const titles = [];
  let offset = 0;
  let nodeStart = -1;
  let depth = 0;
  let quoted = false;
  let escaped = false;
  let started = false;
  let ended = false;
  return (output) => {
    const previousCount = titles.length;
    for (; offset < output.length && !ended; offset++) {
      const char = output[offset];
      if (!started) {
        if (/^[ \t\r\n]$/.test(char)) continue;
        started = true;
        ended = char !== "[";
        if (!ended) depth = 1;
      } else if (quoted) {
        if (escaped) escaped = false;
        else if (char === "\\") escaped = true;
        else if (char === '"') quoted = false;
      } else if (char === '"') {
        quoted = true;
      } else if (char === "[" || char === "{") {
        if (depth === 1 && char === "{") nodeStart = offset;
        depth++;
      } else if (char === "]" || char === "}") {
        depth--;
        if (depth === 1 && nodeStart !== -1) {
          let node;
          try {
            node = JSON.parse(output.slice(nodeStart, offset + 1));
          } catch {
            ended = true;
          }
          nodeStart = -1;
          const title =
            typeof node?.title === "string" ? node.title.trim() : "";
          if (
            title &&
            title.length <= maxTitleLength &&
            !/[\x00-\x1f\x7f\u2028\u2029]/u.test(title)
          ) {
            const { assertLessonLanguage } = require("./ai-language.cjs");
            assertLessonLanguage(language, node);
            titles.push(title);
          }
        }
        if (depth === 0) ended = true;
      }
    }
    if (titles.length !== previousCount) onProgress([...titles]);
  };
}

async function readOllamaStream(
  body,
  maxOutput,
  { onProgress, language, onChunk } = {},
) {
  const invalid = () =>
    new Error("Ollama did not return a complete local response");
  if (!body) throw invalid();

  const decoder = new TextDecoder("utf-8", { fatal: true });
  const updateTitles = onProgress && trackTitles(onProgress, language);
  let wireBytes = 0;
  let outputBytes = 0;
  let pending = "";
  let output = "";
  let done = false;

  function record(line) {
    if (line.length > maxRecordLength) throw invalid();
    if (!line.trim()) return;

    let result;
    try {
      result = JSON.parse(line);
    } catch {
      throw invalid();
    }
    if (
      done ||
      !result ||
      typeof result.done !== "boolean" ||
      typeof result.response !== "string" ||
      result.error ||
      result.remote_host ||
      result.remote_model ||
      result.done_reason === "length"
    ) {
      throw invalid();
    }

    outputBytes += Buffer.byteLength(result.response);
    if (outputBytes > maxOutput) throw invalid();
    output += result.response;
    done = result.done;
    updateTitles?.(output);
  }

  for await (const chunk of body) {
    if (chunk.byteLength) onChunk?.();
    wireBytes += chunk.byteLength;
    if (wireBytes > maxWireBytes) throw invalid();
    try {
      pending += decoder.decode(chunk, { stream: true });
    } catch {
      throw invalid();
    }
    let start = 0;
    for (
      let end = pending.indexOf("\n");
      end !== -1;
      end = pending.indexOf("\n", start)
    ) {
      record(pending.slice(start, end));
      start = end + 1;
    }
    pending = pending.slice(start);
    if (pending.length > maxRecordLength) throw invalid();
  }

  try {
    pending += decoder.decode();
  } catch {
    throw invalid();
  }
  record(pending);
  if (!done) throw invalid();
  return output;
}

module.exports = { readOllamaStream };
