import { exec, layout, panes, run, setShared, terminalRows } from "herdr";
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

// Respect the active layout’s opt-in to HTML rendering.
async function openHtml(path, pane, on) {
  if (!/\.html?$/i.test(path) || !layout()?.link_handlers?.includes("html-browser-links")) return false;
  const browser = await exec("sh", [on ? "-lc" : "-c", "command -v terminal-browser"], { on, timeout: 3000 });
  const executable = browser.stdout.trim();
  if (browser.code !== 0 || !executable.startsWith("/") || /[\0\r\n]/.test(executable)) return false;
  run("pane.split", { pane, direction: "right", argv: [executable, "open", "--no-merge", path] });
  return true;
}

export async function handleLink({ link, source }) {
  if (link.kind !== "file" || !source.tab) return "pass";
  // Herdr resolves an existing directory even when the filename wraps.
  if (link.path && !link.raw.endsWith("/")) return "pass";
  const pane = panes().find(p => p.pane === source.pane);
  if (!pane) return "pass";
  const on = source.machine ?? null;
  const { scroll } = pane;
  for (const raw of candidates(visibleLines(source.terminal, scroll), link.raw)) {
    if (link.path && !raw.startsWith(link.raw)) continue;
    if (!link.path && !raw.startsWith("/") && !source.cwd) continue;
    const path = link.path
      ? link.path.replace(/\/?$/, "/") + raw.slice(link.raw.length)
      : raw.startsWith("/") ? raw : source.cwd + "/" + raw;
    try {
      if ((await exec("test", ["-f", path], { on, timeout: 3000 })).code !== 0) continue;
    } catch {
      return "pass";
    }
    try {
      if (await openHtml(path, source.pane, on)) return "handled";
    } catch {
      // Keep the editor fallback when browser discovery fails.
    }
    const tab = source.tab;
    const editor = panes().find(p => p.tab === tab && p.mod === "file-editor");
    setShared("file-editor.open", { tab, path, on, at: Date.now(), select: null });
    if (editor) run("pane.focus", { pane: editor.pane });
    else run("pane.split", { pane: source.pane, direction: "right", mod: "file-editor", props: { tab } });
    return "handled";
  }
  return "pass";
}
