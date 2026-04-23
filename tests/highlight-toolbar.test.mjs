import assert from "node:assert/strict";
import test from "node:test";

import { getToolbarPosition } from "../src/shared/highlight-toolbar.js";

test("positions toolbar above centered selections", () => {
  assert.deepEqual(
    getToolbarPosition(
      { top: 100, bottom: 120, left: 200, width: 80 },
      { width: 800, height: 600 },
      { width: 120, height: 40 }
    ),
    {
      left: 180,
      top: 52
    }
  );
});

test("keeps toolbar inside the left viewport edge", () => {
  assert.equal(
    getToolbarPosition(
      { top: 100, bottom: 120, left: 4, width: 20 },
      { width: 800, height: 600 },
      { width: 120, height: 40 }
    ).left,
    8
  );
});

test("keeps toolbar inside the right viewport edge", () => {
  assert.equal(
    getToolbarPosition(
      { top: 100, bottom: 120, left: 760, width: 30 },
      { width: 800, height: 600 },
      { width: 120, height: 40 }
    ).left,
    672
  );
});

test("places toolbar below when there is no room above", () => {
  assert.deepEqual(
    getToolbarPosition(
      { top: 12, bottom: 30, left: 200, width: 80 },
      { width: 800, height: 600 },
      { width: 120, height: 40 }
    ),
    {
      left: 180,
      top: 38
    }
  );
});
