import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";

const mock = `export const {exec, layout, panes, run, setShared, terminalRows} = globalThis.herdr;`;
const hooks = registerHooks({
  resolve(id, ctx, next) {
    return id === "herdr" ? { shortCircuit: true, url: "data:text/javascript," + encodeURIComponent(mock) } : next(id, ctx);
  },
});

let handlers, filename, exists, calls;
globalThis.herdr = {
  panes: () => [{ pane: "p", tab: "tab" }],
  layout: () => ({ link_handlers: handlers }),
  terminalRows: () => ({
    total: 2,
    rows: ["  Report (../reports/run-01/", "  " + filename + ")。"].map(line =>
      ({ cells: Array.from(line, text => ({ text })), wrapped: false })),
  }),
  exec: async (command, args, { on }) => {
    calls.push([command, args, on]);
    if (command === "test") return { code: exists ? 0 : 1 };
    return { code: 0, stdout: "/bin/terminal-browser\n" };
  },
  run: (name, opts) => calls.push([name, opts]),
  setShared: (key, value) => calls.push([key, value]),
};
const { handleLink } = await import("./mods/wrapped-links/link.js");
hooks.deregister();
delete globalThis.herdr;
const source = { pane: "p", tab: "tab", terminal: "t" };
const directory = { kind: "file", raw: "../reports/run-01/", path: "/reports/run-01/" };
test.beforeEach(() => {
  handlers = ["html-browser-links", "editor-links", "wrapped-links"];
  filename = "report.html";
  exists = true;
  calls = [];
});

test("resolved directory followed by a bare HTML filename opens the browser", async () => {
  assert.equal(await handleLink({ source, link: directory }), "handled");
  assert.deepEqual(calls[0], ["test", ["-f", "/reports/run-01/report.html"], null]);
  assert.deepEqual(calls.at(-1)[1].argv, ["/bin/terminal-browser", "open", "--no-merge", "/reports/run-01/report.html"]);
});

test("HTML stays in the editor without the HTML handler", async () => {
  handlers = ["wrapped-links"];
  assert.equal(await handleLink({ source, link: directory }), "handled");
  assert.equal(calls[1][0], "file-editor.open");
});

test("a PNG opens the editor and a missing file passes through", async () => {
  filename = "chart.png";
  assert.equal(await handleLink({ source, link: directory }), "handled");
  assert.equal(calls[1][1].path, "/reports/run-01/chart.png");
  exists = false;
  calls = [];
  assert.equal(await handleLink({ source, link: directory }), "pass");
  assert.equal(calls.length, 1);
});

test("leave resolved files alone", async () => {
  assert.equal(await handleLink({ source, link: { ...directory, raw: "./report.html", path: "/report.html" } }), "pass");
  assert.deepEqual(calls, []);
});

const remote = { ...source, machine: "build", cwd: "/work/project" };
const prefix = { ...directory, path: null };
test("remote HTML checks and browser discovery run on the source machine", async () => {
  assert.equal(await handleLink({ source: remote, link: prefix }), "handled");
  const path = "/work/project/../reports/run-01/report.html";
  assert.deepEqual(calls, [
    ["test", ["-f", path], "build"],
    ["sh", ["-lc", "command -v terminal-browser"], "build"],
    ["pane.split", { pane: "p", direction: "right", argv: ["/bin/terminal-browser", "open", "--no-merge", path] }],
  ]);
});

test("remote images use the source editor machine and never fall back to local files", async () => {
  filename = "image.png";
  assert.equal(await handleLink({ source: remote, link: prefix }), "handled");
  assert.equal(calls[0][2], "build");
  assert.equal(calls[1][1].on, "build");
  calls = [];
  exists = false;
  assert.equal(await handleLink({ source: remote, link: prefix }), "pass");
  assert.equal(calls.length, 1);
  assert.equal(calls[0][2], "build");
});
