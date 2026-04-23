import assert from "node:assert/strict";
import test from "node:test";

import {
  createFirestoreRepository,
  createInMemoryFirestoreAdapter
} from "../src/shared/firestore-repository.js";
import { createHighlightCommands } from "../src/shared/highlight-commands.js";
import { createSavedPagesCommands } from "../src/shared/saved-pages-commands.js";

test("lists only pages that have highlights", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const highlightCommands = createHighlightCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const savedPagesCommands = createSavedPagesCommands(repository);

  await highlightCommands.loadPageHighlights("https://example.com/empty");
  await highlightCommands.saveHighlight({
    id: "highlight_1",
    pageUrl: "https://example.com/with-highlight",
    text: "selected text",
    anchor: {
      startOffset: 0,
      endOffset: 13,
      quote: "selected text",
      contextBefore: "",
      contextAfter: ""
    }
  });

  const savedPages = await savedPagesCommands.listSavedPages();

  assert.equal(savedPages.length, 1);
  assert.equal(savedPages[0].highlightCount, 1);
  assert.equal(savedPages[0].normalizedUrl, "https://example.com/with-highlight");
});

test("deletes a saved page and its highlight data", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const highlightCommands = createHighlightCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const savedPagesCommands = createSavedPagesCommands(repository);
  const { page } = await highlightCommands.saveHighlight({
    id: "highlight_1",
    pageUrl: "https://example.com/delete-me",
    text: "selected text",
    anchor: {
      startOffset: 0,
      endOffset: 13,
      quote: "selected text",
      contextBefore: "",
      contextAfter: ""
    }
  });

  await savedPagesCommands.deleteSavedPage(page.pageId);

  assert.equal((await savedPagesCommands.listSavedPages()).length, 0);
  assert.equal((await repository.getPage(page.pageId)), null);
  assert.equal((await repository.listHighlights(page.pageId)).length, 0);
});
