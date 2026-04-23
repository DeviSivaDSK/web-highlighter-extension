import assert from "node:assert/strict";
import test from "node:test";

import { createCommentCommands } from "../src/shared/comment-commands.js";
import {
  createFirestoreRepository,
  createInMemoryFirestoreAdapter
} from "../src/shared/firestore-repository.js";
import { createHighlightCommands } from "../src/shared/highlight-commands.js";

test("creates and lists comments scoped to a highlight", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const highlightCommands = createHighlightCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const commentCommands = createCommentCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const { page, highlight } = await highlightCommands.saveHighlight({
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

  const comment = await commentCommands.addComment({
    id: "comment_1",
    pageId: page.pageId,
    highlightId: highlight.id,
    body: "Needs follow-up",
    createdAt: "2026-04-21T00:00:00.000Z"
  });
  const comments = await commentCommands.listComments(page.pageId, highlight.id);

  assert.equal(comment.authorId, "user_1");
  assert.equal(comments.length, 1);
  assert.equal(comments[0].body, "Needs follow-up");
});

test("streams comment changes", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const commentCommands = createCommentCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });
  const snapshots = [];
  const unsubscribe = commentCommands.listenToComments(
    "page_1",
    "highlight_1",
    (comments) => {
      snapshots.push(comments);
    }
  );

  await commentCommands.addComment({
    id: "comment_1",
    pageId: "page_1",
    highlightId: "highlight_1",
    body: "Realtime comment"
  });

  assert.equal(snapshots.at(-1).length, 1);
  unsubscribe();
});

test("updates and deletes comments", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const commentCommands = createCommentCommands(repository, {
    getCurrentUser() {
      return { uid: "user_1" };
    }
  });

  await commentCommands.addComment({
    id: "comment_1",
    pageId: "page_1",
    highlightId: "highlight_1",
    body: "Original comment"
  });

  const updated = await commentCommands.updateComment({
    pageId: "page_1",
    highlightId: "highlight_1",
    commentId: "comment_1",
    body: "Updated comment"
  });

  assert.equal(updated.body, "Updated comment");

  await commentCommands.deleteComment("page_1", "highlight_1", "comment_1");

  assert.equal(
    (await commentCommands.listComments("page_1", "highlight_1")).length,
    0
  );
});
