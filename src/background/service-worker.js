import { AUTH_STORAGE_KEY } from "../shared/auth.js";
import { createChromeStorageFirestoreAdapter } from "../shared/chrome-storage-firestore-adapter.js";
import { createCommentCommands } from "../shared/comment-commands.js";
import { createFirestoreRepository } from "../shared/firestore-repository.js";
import { createHighlightCommands } from "../shared/highlight-commands.js";
import { readInviteTokenFromUrl } from "../shared/invite.js";
import { MESSAGE_TYPES, PORT_NAMES } from "../shared/messages.js";
import { sendTabMessage } from "../shared/runtime-messaging.js";
import { createSavedPagesCommands } from "../shared/saved-pages-commands.js";
import { createShareCommands } from "../shared/share-commands.js";
import { findTabIdsForPage } from "../shared/tab-matching.js";
import { getPageIdentity } from "../shared/url.js";

const currentSelectionsByTab = new Map();
const selectedHighlightsByTab = new Map();
const tabPageIdByTab = new Map();
const pageSubscriptions = new Map();
const commentSubscriptions = new Map();
const pageIdByPort = new Map();
const commentKeyByPort = new Map();
const sidebarPorts = new Set();
const tabIdByPort = new Map();
const repository = createFirestoreRepository(
  createChromeStorageFirestoreAdapter(chrome.storage.local)
);
const commandOptions = { getCurrentUser };
const highlightCommands = createHighlightCommands(repository, commandOptions);
const shareCommands = createShareCommands(repository, commandOptions);
const commentCommands = createCommentCommands(repository, commandOptions);
const savedPagesCommands = createSavedPagesCommands(repository);

configureSidePanelAction();
chrome.runtime.onInstalled.addListener(configureSidePanelAction);
chrome.runtime.onStartup?.addListener(configureSidePanelAction);

chrome.runtime.onConnect.addListener((port) => {
  if (port.name !== PORT_NAMES.pageHighlights) {
    return;
  }

  if (!port.sender?.tab?.id) {
    sidebarPorts.add(port);
  }

  port.onMessage.addListener((message) => {
    if (message?.type === MESSAGE_TYPES.subscribePage) {
      subscribePortToPage(port, message.pageUrl, message.tabId).catch((error) => {
        postToPort(port, {
          type: MESSAGE_TYPES.highlightsError,
          error: error.message
        });
      });
      return;
    }

    if (message?.type === MESSAGE_TYPES.subscribeComments) {
      subscribePortToComments(port, message.pageId, message.highlightId).catch(
        (error) => {
          postToPort(port, {
            type: MESSAGE_TYPES.commentsError,
            error: error.message
          });
        }
      );
    }
  });

  port.onDisconnect.addListener(() => {
    sidebarPorts.delete(port);
    unsubscribePort(port);
  });
});

chrome.tabs.onActivated.addListener(() => {
  notifySidebarPortsActiveTabChanged();
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
  if (!tab.active || (!changeInfo.url && changeInfo.status !== "complete")) {
    return;
  }

  notifySidebarPortsActiveTabChanged();
});

chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const tabId = sender.tab?.id ?? null;

  if (message?.type === MESSAGE_TYPES.ping) {
    sendResponse({
      ok: true,
      context: "background",
      tabId
    });
    return true;
  }

  if (message?.type === MESSAGE_TYPES.textSelected && tabId !== null) {
    currentSelectionsByTab.set(tabId, message.payload);
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === MESSAGE_TYPES.selectionCleared && tabId !== null) {
    currentSelectionsByTab.delete(tabId);
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === MESSAGE_TYPES.getCurrentSelection) {
    sendResponse({
      ok: true,
      selection:
        tabId === null ? null : currentSelectionsByTab.get(tabId) ?? null
    });
    return true;
  }

  if (message?.type === MESSAGE_TYPES.getActiveTabContext) {
    getActiveTabContext()
      .then((context) => sendResponse({ ok: true, ...context }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.openSidebar) {
    openSidebar(message.windowId)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.sharePage) {
    shareCommands
      .sharePage(message.pageUrl)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.listSavedPages) {
    savedPagesCommands
      .listSavedPages()
      .then((pages) => sendResponse({ ok: true, pages }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.getPageHighlights) {
    getPageHighlights(message.pageId)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.deleteSavedPage) {
    deleteSavedPage(message.pageId)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.deleteHighlight) {
    deleteHighlight(message.payload)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.acceptInvite) {
    acceptInvite(message.inviteToken)
      .then((result) => sendResponse({ ok: true, ...result }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.saveHighlight) {
    highlightCommands
      .saveHighlight(message.payload)
      .then((result) =>
        sendResponse({
          ok: true,
          type: MESSAGE_TYPES.highlightCreated,
          ...result
        })
      )
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.highlightSelected && tabId !== null) {
    setSelectedHighlight(tabId, message.highlightId);
    sendResponse({ ok: true });
    return true;
  }

  if (message?.type === MESSAGE_TYPES.scrollToHighlight) {
    scrollToHighlight(message.tabId, message.highlightId)
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.addComment) {
    commentCommands
      .addComment(message.payload)
      .then((comment) => sendResponse({ ok: true, comment }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.updateComment) {
    commentCommands
      .updateComment(message.payload)
      .then((comment) => sendResponse({ ok: true, comment }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === MESSAGE_TYPES.deleteComment) {
    commentCommands
      .deleteComment(
        message.payload.pageId,
        message.payload.highlightId,
        message.payload.commentId
      )
      .then(() => sendResponse({ ok: true }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  return false;
});

async function subscribePortToPage(port, pageUrl, requestedTabId = null) {
  const tabId = requestedTabId ?? port.sender?.tab?.id ?? null;
  const { page, highlights } = await highlightCommands.loadPageHighlights(pageUrl);

  unsubscribeCommentPort(port);
  unsubscribePagePort(port);

  const subscription = getOrCreatePageSubscription(page.pageId);
  subscription.ports.add(port);
  pageIdByPort.set(port, page.pageId);
  tabIdByPort.set(port, tabId);

  if (tabId !== null) {
    tabPageIdByTab.set(tabId, page.pageId);
  }

  postToPort(port, {
    type: MESSAGE_TYPES.highlightsReady,
    page,
    highlights,
    tabId,
    activeHighlightId:
      tabId === null ? null : selectedHighlightsByTab.get(tabId) ?? null
  });
}

async function deleteSavedPage(pageId) {
  await savedPagesCommands.deleteSavedPage(pageId);
  await notifyTabsPageHighlightsUpdated(pageId, []);

  const subscription = pageSubscriptions.get(pageId);

  if (!subscription) {
    return;
  }

  for (const port of subscription.ports) {
    postToPort(port, {
      type: MESSAGE_TYPES.highlightsUpdated,
      pageId,
      highlights: [],
      activeHighlightId: null
    });
  }
}

async function deleteHighlight(input) {
  if (!input?.pageId || !input?.highlightId) {
    throw new Error("Highlight details are missing");
  }

  await repository.deleteHighlight(input.pageId, input.highlightId);
  const highlights = await repository.listHighlights(input.pageId);

  for (const [tabId, highlightId] of selectedHighlightsByTab.entries()) {
    if (highlightId === input.highlightId && tabPageIdByTab.get(tabId) === input.pageId) {
      selectedHighlightsByTab.delete(tabId);
    }
  }

  await notifyTabsPageHighlightsUpdated(input.pageId, highlights, input.tabId ?? null);
}

async function getPageHighlights(pageId) {
  const page = await repository.getPage(pageId);

  if (!page) {
    throw new Error("Saved page was not found");
  }

  const highlights = await repository.listHighlights(pageId);

  return { page, highlights };
}

async function subscribePortToComments(port, pageId, highlightId) {
  unsubscribeCommentPort(port);

  const comments = await commentCommands.listComments(pageId, highlightId);
  const subscription = getOrCreateCommentSubscription(pageId, highlightId);
  subscription.ports.add(port);
  commentKeyByPort.set(port, createCommentKey(pageId, highlightId));

  postToPort(port, {
    type: MESSAGE_TYPES.commentsUpdated,
    pageId,
    highlightId,
    comments
  });
}

function getOrCreatePageSubscription(pageId) {
  const existingSubscription = pageSubscriptions.get(pageId);

  if (existingSubscription) {
    return existingSubscription;
  }

  const subscription = {
    ports: new Set(),
    unsubscribe: null
  };

  subscription.unsubscribe = highlightCommands.listenToPageHighlights(
    pageId,
    (highlights) => {
      for (const port of subscription.ports) {
        const tabId = tabIdByPort.get(port) ?? null;

        postToPort(port, {
          type: MESSAGE_TYPES.highlightsUpdated,
          pageId,
          highlights,
          activeHighlightId:
            tabId === null ? null : selectedHighlightsByTab.get(tabId) ?? null
        });
      }
    }
  );

  pageSubscriptions.set(pageId, subscription);
  return subscription;
}

function getOrCreateCommentSubscription(pageId, highlightId) {
  const key = createCommentKey(pageId, highlightId);
  const existingSubscription = commentSubscriptions.get(key);

  if (existingSubscription) {
    return existingSubscription;
  }

  const subscription = {
    pageId,
    highlightId,
    ports: new Set(),
    unsubscribe: null
  };

  subscription.unsubscribe = commentCommands.listenToComments(
    pageId,
    highlightId,
    (comments) => {
      for (const port of subscription.ports) {
        postToPort(port, {
          type: MESSAGE_TYPES.commentsUpdated,
          pageId,
          highlightId,
          comments
        });
      }
    }
  );

  commentSubscriptions.set(key, subscription);
  return subscription;
}

async function acceptInvite(inviteToken) {
  const result = await shareCommands.acceptInvite(inviteToken);
  const subscription = pageSubscriptions.get(result.page.pageId);

  if (subscription) {
    for (const port of subscription.ports) {
      postToPort(port, {
        type: MESSAGE_TYPES.currentPage,
        page: result.page
      });
    }
  }

  return result;
}

async function getActiveTabContext() {
  const [tab] = await queryTabs({
    active: true,
    currentWindow: true
  });

  if (!tab?.id || !tab.url) {
    throw new Error("No active tab is available");
  }

  const inviteToken = readInviteTokenFromUrl(tab.url);
  const pageIdentity = getPageIdentity(tab.url);

  return {
    tab: {
      id: tab.id,
      windowId: tab.windowId,
      title: tab.title ?? "",
      url: tab.url
    },
    page: pageIdentity,
    inviteToken
  };
}

async function notifySidebarPortsActiveTabChanged() {
  if (sidebarPorts.size === 0) {
    return;
  }

  try {
    const context = await getActiveTabContext();

    for (const port of sidebarPorts) {
      postToPort(port, {
        type: MESSAGE_TYPES.activeTabChanged,
        ok: true,
        ...context
      });
    }
  } catch (error) {
    for (const port of sidebarPorts) {
      postToPort(port, {
        type: MESSAGE_TYPES.activeTabChanged,
        ok: false,
        error: error.message
      });
    }
  }
}

async function openSidebar(windowId) {
  if (!chrome.sidePanel?.open) {
    throw new Error("Side panel API is unavailable");
  }

  await chrome.sidePanel.open({ windowId });
}

async function scrollToHighlight(tabId, highlightId) {
  await sendTabMessage(tabId, {
    type: MESSAGE_TYPES.scrollToHighlight,
    highlightId
  });
  setSelectedHighlight(tabId, highlightId);
}

function setSelectedHighlight(tabId, highlightId) {
  selectedHighlightsByTab.set(tabId, highlightId);
  const pageId = tabPageIdByTab.get(tabId);

  if (!pageId) {
    return;
  }

  const subscription = pageSubscriptions.get(pageId);

  if (!subscription) {
    return;
  }

  for (const port of subscription.ports) {
    if (tabIdByPort.get(port) === tabId) {
      postToPort(port, {
        type: MESSAGE_TYPES.highlightSelected,
        highlightId,
        tabId
      });
    }
  }
}

function unsubscribePort(port) {
  unsubscribeCommentPort(port);
  unsubscribePagePort(port);
  tabIdByPort.delete(port);
}

function unsubscribePagePort(port) {
  const pageId = pageIdByPort.get(port);

  if (!pageId) {
    return;
  }

  const subscription = pageSubscriptions.get(pageId);

  if (subscription) {
    subscription.ports.delete(port);

    if (subscription.ports.size === 0) {
      subscription.unsubscribe?.();
      pageSubscriptions.delete(pageId);
    }
  }

  pageIdByPort.delete(port);
}

function unsubscribeCommentPort(port) {
  const key = commentKeyByPort.get(port);

  if (!key) {
    return;
  }

  const subscription = commentSubscriptions.get(key);

  if (subscription) {
    subscription.ports.delete(port);

    if (subscription.ports.size === 0) {
      subscription.unsubscribe?.();
      commentSubscriptions.delete(key);
    }
  }

  commentKeyByPort.delete(port);
}

async function getCurrentUser() {
  const result = await chromeStorageGet(AUTH_STORAGE_KEY);
  const authState = result[AUTH_STORAGE_KEY];

  if (authState?.status === "signed-in" && authState.user?.uid) {
    return authState.user;
  }

  return {
    uid: "local-anonymous-user"
  };
}

function configureSidePanelAction() {
  if (!chrome.sidePanel?.setPanelBehavior) {
    return;
  }

  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });
}

async function notifyTabsPageHighlightsUpdated(pageId, highlights, preferredTabId = null) {
  const targetTabIds = new Set(
    findTabIdsForPage(await queryTabs({}), pageId, preferredTabId)
  );

  for (const [tabId, subscribedPageId] of tabPageIdByTab.entries()) {
    if (subscribedPageId === pageId) {
      targetTabIds.add(tabId);
    }
  }

  await Promise.all(
    [...targetTabIds].map(async (tabId) => {
      try {
        await sendTabMessage(tabId, {
          type: MESSAGE_TYPES.highlightsUpdated,
          pageId,
          highlights,
          activeHighlightId: selectedHighlightsByTab.get(tabId) ?? null
        });
      } catch {
        // The tab may not have an active content script receiver anymore.
      }
    })
  );
}

function queryTabs(queryInfo) {
  return new Promise((resolve, reject) => {
    chrome.tabs.query(queryInfo, (tabs) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      resolve(tabs ?? []);
    });
  });
}

function chromeStorageGet(key) {
  return new Promise((resolve, reject) => {
    chrome.storage.local.get(key, (result) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      resolve(result ?? {});
    });
  });
}

function postToPort(port, message) {
  try {
    port.postMessage(message);
  } catch {
    unsubscribePort(port);
  }
}

function createCommentKey(pageId, highlightId) {
  return `${pageId}:${highlightId}`;
}
