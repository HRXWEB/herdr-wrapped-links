import { exec, panes, run, setShared, terminalRows } from "herdr";
import { candidates, logicalLines } from "./match.js";

function visibleLines(terminal, scroll) {
  const total = terminalRows(terminal, 0, 1)?.total ?? 0;
  const start = Math.max(0, (scroll?.offset ?? 0) - 1);
  const end = scroll ? Math.min(total, scroll.offset + scroll.len + 1) : total;
  const rows = [];
  for (let i = start; i < end; i += 128) {
    const page = terminalRows(terminal, i, Math.min(128, end - i));
    if (!page) break;
    rows.push(...page.rows);
  }
  return logicalLines(rows);
}

export async function handleLink({ link, source }) {
  if (link.kind !== "file" || link.path || source.machine || !source.tab) return "pass";
  const pane = panes().find(p => p.pane === source.pane);
  if (!pane) return "pass";
  const { scroll } = pane;
  for (const raw of candidates(visibleLines(source.terminal, scroll), link.raw)) {
    if (!raw.startsWith("/") && !source.cwd) continue;
    const path = raw.startsWith("/") ? raw : source.cwd + "/" + raw;
    try {
      if ((await exec("test", ["-f", path], { timeout: 3000 })).code !== 0) continue;
    } catch {
      return "pass";
    }
    const tab = source.tab;
    const editor = panes().find(p => p.tab === tab && p.mod === "file-editor");
    setShared("file-editor.open", { tab, path, on: null, at: Date.now(), select: null });
    if (editor) run("pane.focus", { pane: editor.pane });
    else run("pane.split", { pane: source.pane, direction: "right", mod: "file-editor", props: { tab } });
    return "handled";
  }
  return "pass";
}
