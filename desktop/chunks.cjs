"use strict";

// Budgets limit a single inference, never the number of concepts or source length.
// Keep separators so concatenation restores the input, even for long unbroken lines.
function* chunks(source, limit) {
  for (let start = 0; start < source.length;) {
    let end = Math.min(start + limit, source.length);
    if (end < source.length) {
      const window = source.slice(start + Math.floor(limit / 2), end);
      for (const separator of ["\f", "\n\n", "\n", ". ", " "]) {
        const cut = window.lastIndexOf(separator);
        if (cut < 0) continue;
        end -= window.length - cut - separator.length;
        break;
      }
      if (/[\uD800-\uDBFF]/.test(source[end - 1])) end--;
    }
    yield source.slice(start, end);
    start = end;
  }
}
module.exports = { chunks };
