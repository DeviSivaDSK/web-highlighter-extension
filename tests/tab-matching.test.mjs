import assert from "node:assert/strict";
import test from "node:test";

import { findTabIdsForPage } from "../src/shared/tab-matching.js";
import { createPageId } from "../src/shared/url.js";

test("finds matching tab ids for a page across normalized URLs", () => {
  const pageId = createPageId("https://developer.mozilla.org/en-US/docs/Web/JavaScript");
  const tabs = [
    {
      id: 11,
      url: "https://developer.mozilla.org/en-US/docs/Web/JavaScript?utm_source=test#intro"
    },
    {
      id: 12,
      url: "https://developer.mozilla.org/en-US/docs/CSS"
    },
    {
      id: 13,
      url: "chrome://extensions"
    },
    {
      id: 14,
      url: "https://DEVELOPER.MOZILLA.ORG/en-US/docs/Web/JavaScript"
    }
  ];

  assert.deepEqual(findTabIdsForPage(tabs, pageId, 99), [99, 11, 14]);
});
