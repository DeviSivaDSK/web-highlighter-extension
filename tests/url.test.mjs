import assert from "node:assert/strict";
import test from "node:test";

import {
  createPageId,
  getPageIdentity,
  normalizePageUrl
} from "../src/shared/url.js";

test("normalizes host casing and trailing slashes", () => {
  assert.equal(
    normalizePageUrl("https://EXAMPLE.com/articles/"),
    "https://example.com/articles"
  );

  assert.equal(
    createPageId("https://EXAMPLE.com/articles/"),
    createPageId("https://example.com/articles")
  );
});

test("removes fragments from page identity", () => {
  assert.equal(
    normalizePageUrl("https://example.com/articles/intro#comments"),
    "https://example.com/articles/intro"
  );
});

test("sorts meaningful query strings and removes tracking query strings", () => {
  assert.equal(
    normalizePageUrl(
      "https://example.com/search?utm_source=newsletter&b=2&a=1"
    ),
    "https://example.com/search?a=1&b=2"
  );
});

test("preserves protocol as part of page identity", () => {
  assert.equal(
    normalizePageUrl("HTTP://Example.com/docs"),
    "http://example.com/docs"
  );
  assert.notEqual(
    createPageId("http://example.com/docs"),
    createPageId("https://example.com/docs")
  );
});

test("returns normalized URL and page ID together", () => {
  assert.deepEqual(getPageIdentity("https://Example.com/a/?z=9#top"), {
    pageId: createPageId("https://example.com/a?z=9"),
    normalizedUrl: "https://example.com/a?z=9"
  });
});
