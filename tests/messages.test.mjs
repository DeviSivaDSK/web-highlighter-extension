import assert from "node:assert/strict";
import test from "node:test";

import { MESSAGE_TYPES, PORT_NAMES } from "../src/shared/messages.js";

test("message contracts cover extension contexts and core actions", () => {
  for (const key of [
    "authStateChanged",
    "currentPage",
    "highlightCreated",
    "highlightSelected",
    "scrollToHighlight",
    "shareRequest",
    "sharePage",
    "acceptInvite",
    "activeTabChanged",
    "listSavedPages",
    "deleteHighlight",
    "deleteSavedPage",
    "getPageHighlights",
    "updateComment",
    "deleteComment"
  ]) {
    assert.equal(typeof MESSAGE_TYPES[key], "string");
  }

  assert.equal(PORT_NAMES.pageHighlights, "WEB_HIGHLIGHTER_PAGE_HIGHLIGHTS");
});
