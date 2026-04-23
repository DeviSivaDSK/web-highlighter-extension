import assert from "node:assert/strict";
import test from "node:test";

import {
  createFirestoreRepository,
  createInMemoryFirestoreAdapter
} from "../src/shared/firestore-repository.js";
import { createHighlightCommands } from "../src/shared/highlight-commands.js";

test("loads an initialized page and saves a highlight", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const commands = createHighlightCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });

  const initial = await commands.loadPageHighlights("https://example.com/a#top");

  assert.equal(initial.page.normalizedUrl, "https://example.com/a");
  assert.deepEqual(initial.highlights, []);

  const saved = await commands.saveHighlight({
    id: "highlight_1",
    pageUrl: "https://example.com/a",
    text: "selected text",
    anchor: {
      startOffset: 0,
      endOffset: 13,
      quote: "selected text",
      contextBefore: "",
      contextAfter: ""
    },
    createdAt: "2026-04-21T00:00:00.000Z",
    color: "yellow"
  });

  assert.equal(saved.page.pageId, initial.page.pageId);
  assert.equal(saved.highlight.createdBy, "user_1");
  assert.equal(saved.highlight.text, "selected text");

  const reloaded = await commands.loadPageHighlights("https://example.com/a");

  assert.equal(reloaded.highlights.length, 1);
  assert.equal(reloaded.highlights[0].id, "highlight_1");
});

test("streams page highlight changes and unsubscribes cleanly", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const commands = createHighlightCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const { page } = await commands.loadPageHighlights("https://example.com/a");
  const snapshots = [];
  const unsubscribe = commands.listenToPageHighlights(page.pageId, (highlights) => {
    snapshots.push(highlights);
  });

  await commands.saveHighlight({
    id: "highlight_1",
    pageUrl: "https://example.com/a",
    text: "selected text",
    anchor: {
      startOffset: 0,
      endOffset: 13,
      quote: "selected text",
      contextBefore: "",
      contextAfter: ""
    }
  });

  assert.equal(snapshots.at(-1).length, 1);
  unsubscribe();

  await commands.saveHighlight({
    id: "highlight_2",
    pageUrl: "https://example.com/a",
    text: "second text",
    anchor: {
      startOffset: 14,
      endOffset: 25,
      quote: "second text",
      contextBefore: "",
      contextAfter: ""
    }
  });

  assert.equal(snapshots.at(-1).length, 1);
});
