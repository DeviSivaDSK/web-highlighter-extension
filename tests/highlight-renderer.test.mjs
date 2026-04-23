import assert from "node:assert/strict";
import test from "node:test";

import {
  createHighlightSegments,
  getHighlightIdFromEventTarget,
  resolveAnchorOffsets
} from "../src/shared/highlight-renderer.js";

test("resolves an anchor from exact offsets", () => {
  assert.deepEqual(
    resolveAnchorOffsets("alpha beta gamma", {
      startOffset: 6,
      endOffset: 10,
      quote: "beta",
      contextBefore: "alpha ",
      contextAfter: " gamma"
    }),
    {
      startOffset: 6,
      endOffset: 10
    }
  );
});

test("resolves an anchor from quote and context after offsets drift", () => {
  assert.deepEqual(
    resolveAnchorOffsets("prefix alpha beta gamma suffix", {
      startOffset: 0,
      endOffset: 4,
      quote: "beta",
      contextBefore: "alpha ",
      contextAfter: " gamma"
    }),
    {
      startOffset: 13,
      endOffset: 17
    }
  );
});

test("creates render segments across multiple text parts", () => {
  const firstNode = { id: "first" };
  const secondNode = { id: "second" };
  const thirdNode = { id: "third" };

  assert.deepEqual(
    createHighlightSegments(
      [
        { node: firstNode, startOffset: 0, endOffset: 5 },
        { node: secondNode, startOffset: 5, endOffset: 11 },
        { node: thirdNode, startOffset: 11, endOffset: 16 }
      ],
      3,
      13
    ),
    [
      { node: firstNode, startOffset: 3, endOffset: 5 },
      { node: secondNode, startOffset: 0, endOffset: 6 },
      { node: thirdNode, startOffset: 0, endOffset: 2 }
    ]
  );
});

test("reads highlight ID from a clicked mark", () => {
  const mark = {
    closest(selector) {
      assert.equal(selector, ".web-highlighter-mark");
      return {
        getAttribute(name) {
          assert.equal(name, "data-web-highlighter-id");
          return "highlight_123";
        }
      };
    }
  };

  assert.equal(getHighlightIdFromEventTarget(mark), "highlight_123");
});
