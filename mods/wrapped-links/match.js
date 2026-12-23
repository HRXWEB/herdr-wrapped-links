// A hard line break leaves indentation on the next row. Only join tokens
// touching that boundary, with an explicit path root and a filename suffix.
const HEAD = /(?:^|[\s(\[<"'（])((?:\.\.?\/|\/(?!\/))[\p{L}\p{N}_.@+%\/-]*)$/u;
const TAIL = /^\s*([\p{L}\p{N}_.@+%\/-]+\.[a-zA-Z0-9]+)(?=$|[\s)\]>"'）,。，])/u;
const ROOT = /^(?:\.\.?\/|\/)/;

export function* candidates(lines, raw) {
  const forward = ROOT.test(raw);
  if (!forward && !/\.[a-zA-Z0-9]+$/.test(raw)) return;
  for (let i = 0; i + 1 < lines.length; i++) {
    const head = HEAD.exec(lines[i].trimEnd())?.[1];
    if (!head || (forward && head !== raw)) continue;
    const tail = TAIL.exec(lines[i + 1])?.[1];
    if (!tail || ROOT.test(tail) || (!forward && tail !== raw)) continue;
    yield head + tail;
  }
}

export function logicalLines(rows) {
  const lines = [];
  let line = "";
  for (const row of rows) {
    line += row.cells.map(c => c.text || " ").join("");
    if (!row.wrapped) {
      lines.push(line);
      line = "";
    }
  }
  if (line) lines.push(line);
  return lines;
}
