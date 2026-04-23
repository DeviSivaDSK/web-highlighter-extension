import assert from "node:assert/strict";
import test from "node:test";

import {
  createFirestoreRepository,
  createInMemoryFirestoreAdapter
} from "../src/shared/firestore-repository.js";

test("finds or creates a page record for a normalized URL", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());

  const page = await repository.findOrCreatePage({
    url: "https://Example.com/article/#intro",
    ownerId: "user_1",
    createdAt: "2026-04-21T00:00:00.000Z"
  });
  const samePage = await repository.findOrCreatePage({
    url: "https://example.com/article",
    ownerId: "user_2"
  });

  assert.equal(page.pageId, samePage.pageId);
  assert.equal(page.normalizedUrl, "https://example.com/article");
  assert.deepEqual(page.collaborators, ["user_1"]);
});

test("creates, listens to, reads, and deletes highlights", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const seenSnapshots = [];
  const unsubscribe = repository.listenToHighlights("page_1", (highlights) => {
    seenSnapshots.push(highlights);
  });

  const highlight = await repository.createHighlight({
    id: "highlight_1",
    pageId: "page_1",
    text: "selected text",
    anchor: {
      startOffset: 0,
      endOffset: 13,
      quote: "selected text",
      contextBefore: "",
      contextAfter: ""
    },
    createdBy: "user_1",
    createdAt: "2026-04-21T00:00:00.000Z"
  });

  assert.equal(highlight.color, "yellow");
  assert.equal((await repository.getHighlight("page_1", "highlight_1")).text, "selected text");
  assert.equal((await repository.listHighlights("page_1")).length, 1);
  assert.equal(seenSnapshots.at(-1).length, 1);

  await repository.createComment({
    id: "comment_1",
    pageId: "page_1",
    highlightId: "highlight_1",
    body: "looks important",
    authorId: "user_1",
    createdAt: "2026-04-21T00:01:00.000Z"
  });
  assert.equal((await repository.listComments("page_1", "highlight_1")).length, 1);

  await repository.deleteHighlight("page_1", "highlight_1");
  assert.equal((await repository.listHighlights("page_1")).length, 0);
  assert.equal((await repository.listComments("page_1", "highlight_1")).length, 0);
  assert.equal(seenSnapshots.at(-1).length, 0);

  unsubscribe();
});
