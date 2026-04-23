import { getPageIdentity } from "./url.js";

export function findTabIdsForPage(tabs, pageId, preferredTabId = null) {
  const targetTabIds = new Set();

  if (preferredTabId !== null) {
    targetTabIds.add(preferredTabId);
  }

  for (const tab of tabs ?? []) {
    if (typeof tab?.id !== "number" || !tab.url) {
      continue;
    }

    try {
      if (getPageIdentity(tab.url).pageId === pageId) {
        targetTabIds.add(tab.id);
      }
    } catch {
      // Ignore tabs that do not expose highlightable URLs.
    }
  }

  return [...targetTabIds];
}
