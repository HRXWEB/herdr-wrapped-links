import assert from "node:assert/strict";
import test from "node:test";
import { candidates, logicalLines } from "./match.js";

const head = "../image-";
const tail = "pose/artifacts/gallery/ranges.png";
const lines = ["  效果图 (../image-pose/examples.png) · 分布 (" + head + "   ", "  " + tail + ")"];
test("both clicks reconstruct only the second link", () => {
  for (const raw of [head, tail]) assert.deepEqual([...candidates(lines, raw)], [head + tail]);
});
test("explicit roots look down and extension-bearing tails look up", () => {
  for (const start of ["/tmp/资料/", "./data/", "../v1.2/"]) {
    const end = "xx/../xx.ext";
    for (const raw of [start, end]) assert.deepEqual([...candidates([start, end], raw)], [start + end]);
  }
});
test("reject unrelated, separated and independently rooted tokens", () => {
  for (const rows of [[head, "", tail], [head + " text", tail], [head, "text " + tail],
    [head, "./photo.png"], [head, "/tmp/foo.png"], [head, "../x.png"],
    ["https://example.org/", tail], ["unrooted/path", tail], [head, "foo/bar"]]) {
    for (const raw of rows) assert.deepEqual([...candidates(rows, raw)], []);
  }
});
test("a narrower split can soft-wrap either side of the hard break", () => {
  const row = (s, wrapped) => ({ cells: Array.from(s, text => ({ text })), wrapped });
  const joined = logicalLines([row("图 (..", true), row("/image-", false),
    row("  pose/art", true), row(tail.slice(8) + ")", false)]);
  for (const raw of [head, tail]) assert.deepEqual([...candidates(joined, raw)], [head + tail]);
});
