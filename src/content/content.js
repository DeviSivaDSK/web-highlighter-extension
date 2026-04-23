(function initializeWebHighlighterContent() {
  const readyAttribute = "data-web-highlighter-content-ready";
  const acceptInviteMessageType = "WEB_HIGHLIGHTER_ACCEPT_INVITE";
  const highlightPortName = "WEB_HIGHLIGHTER_PAGE_HIGHLIGHTS";
  const highlightsUpdatedMessageType = "WEB_HIGHLIGHTER_HIGHLIGHTS_UPDATED";
  const highlightSelectedMessageType = "WEB_HIGHLIGHTER_HIGHLIGHT_SELECTED";
  const saveHighlightMessageType = "WEB_HIGHLIGHTER_SAVE_HIGHLIGHT";
  const scrollToHighlightMessageType = "WEB_HIGHLIGHTER_SCROLL_TO_HIGHLIGHT";
  const selectionMessageType = "WEB_HIGHLIGHTER_TEXT_SELECTED";
  const selectionClearedMessageType = "WEB_HIGHLIGHTER_SELECTION_CLEARED";

  if (document.documentElement.hasAttribute(readyAttribute)) {
    return;
  }

  document.documentElement.setAttribute(readyAttribute, "true");

  const anchorModulePromise = importExtensionModule("shared/anchor.js");
  const rendererModulePromise = importExtensionModule(
    "shared/highlight-renderer.js"
  );
  const toolbarModulePromise = importExtensionModule("shared/highlight-toolbar.js");
  const inviteModulePromise = importExtensionModule("shared/invite.js");
  let currentSelectionDetails = null;
  let highlightPort = null;
  let lastSelectionSignature = "";
  let removeHighlightClickHandler = null;
  let renderedHighlightIds = new Set();
  let selectionTimer = 0;
  let toolbar = null;

  try {
    chrome.runtime.sendMessage(
      {
        type: "WEB_HIGHLIGHTER_PING",
        source: "content"
      },
      () => {
        chrome.runtime.lastError;
      }
    );
  } catch {
    // Stale content scripts can survive an extension reload until the page refreshes.
  }

  initializeHighlightUi();
  acceptInviteFromCurrentUrl();
  subscribeToPageHighlights();

  try {
    chrome.runtime.onMessage.addListener(handleRuntimeMessage);
  } catch {
    // Stale content scripts can survive an extension reload until the page refreshes.
  }

  function handleRuntimeMessage(message, sender, sendResponse) {
    if (message?.type === scrollToHighlightMessageType) {
      scrollToHighlight(message.highlightId)
        .then((didScroll) => sendResponse({ ok: didScroll }))
        .catch((error) => sendResponse({ ok: false, error: error.message }));
      return true;
    }

    if (message?.type === highlightsUpdatedMessageType) {
      renderHighlightSnapshot(message.highlights ?? [], {
        reconcile: true
      })
        .then(() => sendResponse({ ok: true }))
        .catch((error) => sendResponse({ ok: false, error: error.message }));
      return true;
    }

    return false;
  }

  document.addEventListener("selectionchange", scheduleSelectionCheck);
  document.addEventListener("mouseup", scheduleSelectionCheck);
  document.addEventListener("keyup", handleKeyUp);
  window.addEventListener("pagehide", cleanup);

  function handleKeyUp(event) {
    const key = typeof event.key === "string" ? event.key : "";

    if (
      key === "Shift" ||
      key.startsWith("Arrow") ||
      key === "Escape"
    ) {
      scheduleSelectionCheck();
    }
  }

  async function initializeHighlightUi() {
    try {
      const [{ attachHighlightClickHandler }, { createFloatingToolbar }] =
        await Promise.all([rendererModulePromise, toolbarModulePromise]);

      toolbar = createFloatingToolbar(document, {
        onHighlight: handleHighlightAction
      });
      removeHighlightClickHandler = attachHighlightClickHandler(
        document,
        (highlightId) => {
          sendRuntimeMessage({
            type: highlightSelectedMessageType,
            source: "content",
            highlightId
          });
        }
      );
    } catch {
      cleanup();
    }
  }

  function subscribeToPageHighlights() {
    try {
      highlightPort = chrome.runtime.connect({
        name: highlightPortName
      });
      highlightPort.onMessage.addListener(handleHighlightPortMessage);
      highlightPort.onDisconnect.addListener(() => {
        highlightPort = null;
      });
      highlightPort.postMessage({
        type: "WEB_HIGHLIGHTER_SUBSCRIBE_PAGE",
        pageUrl: window.location.href
      });
    } catch {
      highlightPort = null;
    }
  }

  async function handleHighlightPortMessage(message) {
    if (
      message?.type === "WEB_HIGHLIGHTER_HIGHLIGHTS_READY" ||
      message?.type === "WEB_HIGHLIGHTER_HIGHLIGHTS_UPDATED"
    ) {
      await renderHighlightSnapshot(message.highlights ?? [], {
        reconcile: true
      });
      return;
    }

    if (message?.type === "WEB_HIGHLIGHTER_HIGHLIGHTS_ERROR") {
      toolbar?.showStatus("Highlight sync unavailable", "error");
    }
  }

  function scheduleSelectionCheck() {
    window.clearTimeout(selectionTimer);
    selectionTimer = window.setTimeout(handleSelectionChange, 80);
  }

  async function handleSelectionChange() {
    let details = null;

    try {
      details = await getCurrentSelectionDetails();
    } catch {
      toolbar?.hide();
      return;
    }

    if (!details) {
      currentSelectionDetails = null;
      toolbar?.hide();

      if (lastSelectionSignature !== "") {
        lastSelectionSignature = "";
        sendRuntimeMessage({
          type: selectionClearedMessageType,
          source: "content"
        });
      }

      return;
    }

    currentSelectionDetails = details;
    toolbar?.show(details.rect);

    const signature = [
      details.text,
      details.anchor.startOffset,
      details.anchor.endOffset,
      Math.round(details.rect.top),
      Math.round(details.rect.left)
    ].join("|");

    if (signature === lastSelectionSignature) {
      return;
    }

    lastSelectionSignature = signature;
    sendRuntimeMessage({
      type: selectionMessageType,
      source: "content",
      payload: details
    });
  }

  async function handleHighlightAction() {
    if (!currentSelectionDetails) {
      return;
    }

    const highlight = createLocalHighlight(currentSelectionDetails);

    await renderHighlightSnapshot([highlight], {
      reconcile: false
    });
    clearPageSelection();
    toolbar?.showStatus("Saving...", "neutral");

    try {
      const response = await requestRuntimeMessage({
        type: saveHighlightMessageType,
        source: "content",
        payload: {
          id: highlight.id,
          pageUrl: currentSelectionDetails.pageUrl,
          text: currentSelectionDetails.text,
          anchor: currentSelectionDetails.anchor,
          createdAt: highlight.createdAt,
          color: highlight.color
        }
      });

      if (!response?.ok) {
        throw new Error(response?.error ?? "Highlight sync failed");
      }

      toolbar?.hide();
    } catch (error) {
      const { markHighlightSyncFailed } = await rendererModulePromise;
      markHighlightSyncFailed(document, highlight.id);
      toolbar?.showStatus("Sync failed", "error");
    }
  }

  async function acceptInviteFromCurrentUrl() {
    try {
      const { readInviteTokenFromUrl } = await inviteModulePromise;
      const inviteToken = readInviteTokenFromUrl(window.location.href);

      if (!inviteToken) {
        return;
      }

      const response = await requestRuntimeMessage({
        type: acceptInviteMessageType,
        source: "content",
        inviteToken
      });

      if (!response?.ok) {
        throw new Error(response?.error ?? "Invite could not be accepted");
      }

      toolbar?.showStatus("Shared page joined", "neutral");
    } catch {
      toolbar?.showStatus("Invite unavailable", "error");
    }
  }

  async function renderHighlightSnapshot(highlights, options = {}) {
    const { reconcileRenderedHighlights, renderHighlight } =
      await rendererModulePromise;

    if (options.reconcile) {
      reconcileRenderedHighlights(document.body, highlights);
      renderedHighlightIds = new Set(highlights.map((highlight) => highlight.id));
      return;
    }

    for (const highlight of highlights) {
      if (renderedHighlightIds.has(highlight.id)) {
        continue;
      }

      const marks = renderHighlight(document.body, highlight);

      if (marks.length > 0) {
        renderedHighlightIds.add(highlight.id);
      }
    }
  }

  async function scrollToHighlight(highlightId) {
    const { scrollToHighlight: scrollToRenderedHighlight } =
      await rendererModulePromise;
    const didScroll = scrollToRenderedHighlight(document, highlightId);

    if (didScroll) {
      sendRuntimeMessage({
        type: highlightSelectedMessageType,
        source: "content",
        highlightId
      });
    }

    return didScroll;
  }

  async function getCurrentSelectionDetails() {
    const selection = window.getSelection();

    if (!selection || selection.rangeCount === 0 || selection.isCollapsed) {
      return null;
    }

    const selectedText = selection.toString();

    if (selectedText.trim() === "") {
      return null;
    }

    const range = selection.getRangeAt(0);
    const {
      buildAnchorFromRange,
      getSelectionRectangle,
      isIgnoredSelectionNode
    } = await anchorModulePromise;

    if (isIgnoredSelectionNode(range.commonAncestorContainer)) {
      return null;
    }

    return {
      text: selectedText,
      anchor: buildAnchorFromRange(range, {
        root: document.body
      }),
      rect: getSelectionRectangle(range),
      pageUrl: window.location.href
    };
  }

  function sendRuntimeMessage(message) {
    try {
      chrome.runtime.sendMessage(message, () => {
        chrome.runtime.lastError;
      });
    } catch {
      // Stale content scripts can survive an extension reload until the page refreshes.
    }
  }

  function requestRuntimeMessage(message) {
    return new Promise((resolve, reject) => {
      try {
        chrome.runtime.sendMessage(message, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }

          resolve(response);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  function importExtensionModule(path) {
    try {
      return import(chrome.runtime.getURL(path));
    } catch (error) {
      return Promise.reject(error);
    }
  }

  function createLocalHighlight(selection) {
    return {
      id: createHighlightId(),
      pageId: "pending",
      text: selection.text,
      anchor: selection.anchor,
      createdBy: "pending",
      createdAt: new Date().toISOString(),
      color: "yellow"
    };
  }

  function createHighlightId() {
    if (crypto.randomUUID) {
      return `highlight_${crypto.randomUUID()}`;
    }

    return `highlight_${Date.now().toString(36)}_${Math.random()
      .toString(36)
      .slice(2)}`;
  }

  function clearPageSelection() {
    window.getSelection()?.removeAllRanges();
  }

  function cleanup() {
    window.clearTimeout(selectionTimer);
    document.removeEventListener("selectionchange", scheduleSelectionCheck);
    document.removeEventListener("mouseup", scheduleSelectionCheck);
    document.removeEventListener("keyup", handleKeyUp);
    try {
      chrome.runtime.onMessage.removeListener(handleRuntimeMessage);
    } catch {
      // Stale content scripts can survive an extension reload until the page refreshes.
    }

    try {
      highlightPort?.disconnect();
    } catch {
      // Stale content scripts can survive an extension reload until the page refreshes.
    }

    removeHighlightClickHandler?.();
    toolbar?.destroy();
  }
})();
