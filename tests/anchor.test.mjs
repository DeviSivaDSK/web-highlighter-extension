import assert from "node:assert/strict";
import test from "node:test";

import {
  buildAnchorFromTextParts,
  buildAnchorFromTextSnapshot
} from "../src/shared/anchor.js";

test("captures anchor offsets for single-node text", () => {
  const anchor = buildAnchorFromTextSnapshot("The quick brown fox", 4, 9, {
    contextLength: 4
  });

  assert.deepEqual(anchor, {
    startOffset: 4,
    endOffset: 9,
    quote: "quick",
    contextBefore: "The ",
    contextAfter: " bro"
  });
});

test("captures anchor offsets across multi-node text parts", () => {
  const anchor = buildAnchorFromTextParts(
    ["The quick ", "brown", " fox"],
    1,
    0,
    2,
    0
  );

  assert.equal(anchor.startOffset, 10);
  assert.equal(anchor.endOffset, 15);
  assert.equal(anchor.quote, "brown");
});

test("captures the selected repeated text occurrence", () => {
  const text = "alpha beta alpha beta";
  const secondAlphaStart = text.indexOf("alpha", 1);
  const anchor = buildAnchorFromTextSnapshot(
    text,
    secondAlphaStart,
    secondAlphaStart + "alpha".length
  );

  assert.equal(anchor.startOffset, 11);
  assert.equal(anchor.endOffset, 16);
  assert.equal(anchor.quote, "alpha");
});

test("captures nested inline text from separate parts", () => {
  const anchor = buildAnchorFromTextParts(
    ["Read ", "very ", "important", " notes"],
    1,
    0,
    3,
    0,
    { contextLength: 5 }
  );

  assert.deepEqual(anchor, {
    startOffset: 5,
    endOffset: 19,
    quote: "very important",
    contextBefore: "Read ",
    contextAfter: " note"
  });
});
