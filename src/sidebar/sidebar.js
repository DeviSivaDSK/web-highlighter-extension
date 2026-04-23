import { MESSAGE_TYPES, PORT_NAMES } from "../shared/messages.js";
import {
  connectRuntimePort,
  sendRuntimeMessage
} from "../shared/runtime-messaging.js";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";

const closePagesPanelButton = document.querySelector("#close-pages-panel");
const copyInviteLinkButton = document.querySelector("#copy-invite-link");
const emptyState = document.querySelector("#sidebar-empty");
const feedback = document.querySelector("#sidebar-feedback");
const highlightList = document.querySelector("#highlight-list");
const pageOptions = document.querySelector("#page-options");
const pageTitle = document.querySelector("#page-title");
const pagesButton = document.querySelector("#pages-button");
const pagesControl = document.querySelector("#pages-control");
const pagesEmpty = document.querySelector("#pages-empty");
const pagesMenu = document.querySelector("#pages-menu");
const pagesPanel = document.querySelector("#pages-panel");
const refreshHighlightsButton = document.querySelector("#refresh-highlights");
const selectedHighlightList = document.querySelector("#selected-highlight-list");
const selectedPageEmpty = document.querySelector("#selected-page-empty");

let activeHighlightId = null;
let commentsByHighlightId = new Map();
let context = null;
let currentHighlights = [];
let currentPage = null;
let editingCommentId = null;
let expandedHighlightId = null;
let port = null;
let savedPages = [];
let selectedHighlights = [];
let selectedPage = null;

initializeSidebar();

pagesButton?.addEventListener("click", async (event) => {
  event.stopPropagation();
  await togglePagesMenu();
});

pageOptions?.addEventListener("click", async (event) => {
  const option = event.target.closest("[data-page-option]");

  if (!option) {
    return;
  }

  closePagesMenu();
  await handlePageSelection(option.dataset.pageOption);
});

refreshHighlightsButton?.addEventListener("click", async () => {
  await refreshHighlights();
});

copyInviteLinkButton?.addEventListener("click", async () => {
  await copyInviteLink();
});

closePagesPanelButton?.addEventListener("click", async () => {
  await closeSelectedPagePanel();
});

document.addEventListener("click", (event) => {
  if (!pagesControl?.contains(event.target)) {
    closePagesMenu();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closePagesMenu();
  }
});

highlightList?.addEventListener("click", async (event) => {
  const commentAction = event.target.closest("[data-comment-action]");

  if (commentAction) {
    await handleCommentAction(commentAction);
    return;
  }

  const commentToggle = event.target.closest("[data-comment-toggle]");

  if (commentToggle) {
    await toggleHighlightComments(commentToggle.dataset.commentToggle);
    return;
  }

  const highlightAction = event.target.closest("[data-highlight-action]");

  if (highlightAction) {
    await handleHighlightAction(highlightAction);
    return;
  }

  const highlightButton = event.target.closest("[data-highlight-id]");

  if (highlightButton) {
    await selectHighlight(highlightButton.dataset.highlightId, true);
  }
});

highlightList?.addEventListener("keydown", (event) => {
  const buttons = [...highlightList.querySelectorAll("[data-highlight-id]")];
  const currentIndex = buttons.indexOf(document.activeElement);

  if (currentIndex < 0) {
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    buttons[Math.min(currentIndex + 1, buttons.length - 1)]?.focus();
  }

  if (event.key === "ArrowUp") {
    event.preventDefault();
    buttons[Math.max(currentIndex - 1, 0)]?.focus();
  }
});

selectedHighlightList?.addEventListener("click", async (event) => {
  const actionButton = event.target.closest("[data-selected-highlight-action]");

  if (!actionButton) {
    return;
  }

  if (actionButton.dataset.selectedHighlightAction === "open") {
    openSelectedPageInNewTab();
    return;
  }

  if (actionButton.dataset.selectedHighlightAction === "delete") {
    await deleteSelectedHighlight(actionButton.dataset.highlightId);
  }
});

async function initializeSidebar() {
  try {
    closePagesMenu();
    renderSelectedPagePanel();
    setLoading("Loading current page...");
    const nextContext = await sendRuntimeMessage({
      type: MESSAGE_TYPES.getActiveTabContext,
      source: "sidebar"
    });

    if (!nextContext?.ok) {
      throw new Error(nextContext?.error ?? "Active tab is unavailable");
    }

    await applyActiveContext(nextContext);
  } catch (error) {
    clearCurrentPageState();
    setError(error.message);
  }
}

function connectToBackground() {
  if (port) {
    return;
  }

  port = connectRuntimePort(PORT_NAMES.pageHighlights);
  port.onMessage.addListener(handlePortMessage);
  port.onDisconnect.addListener(() => {
    setError("Disconnected from the extension background.");
    port = null;
  });
}

function subscribeToCurrentPage() {
  connectToBackground();
  port.postMessage({
    type: MESSAGE_TYPES.subscribePage,
    pageUrl: context.tab.url,
    tabId: context.tab.id
  });
}

async function handlePortMessage(message) {
  if (message?.type === MESSAGE_TYPES.activeTabChanged) {
    if (!message.ok) {
      clearCurrentPageState();
      setError(message.error ?? "Active tab is unavailable");
      return;
    }

    await applyActiveContext(message);
    return;
  }

  if (
    message?.type === MESSAGE_TYPES.highlightsReady ||
    message?.type === MESSAGE_TYPES.highlightsUpdated
  ) {
    currentPage = message.page ?? currentPage;
    currentHighlights = message.highlights ?? [];
    activeHighlightId = message.activeHighlightId ?? activeHighlightId;
    renderPagePicker();
    renderSelectedPagePanel();
    renderHighlightList();
    return;
  }

  if (message?.type === MESSAGE_TYPES.highlightSelected) {
    await selectHighlight(message.highlightId, false);
    return;
  }

  if (message?.type === MESSAGE_TYPES.currentPage) {
    currentPage = message.page;
    renderPagePicker();
    renderSelectedPagePanel();
    return;
  }

  if (message?.type === MESSAGE_TYPES.commentsUpdated) {
    commentsByHighlightId.set(message.highlightId, message.comments ?? []);

    if (expandedHighlightId === message.highlightId) {
      renderHighlightList();
    }

    return;
  }

  if (
    message?.type === MESSAGE_TYPES.highlightsError ||
    message?.type === MESSAGE_TYPES.commentsError
  ) {
    setError(message.error ?? "Realtime updates are unavailable");
  }
}

async function applyActiveContext(nextContext, options = {}) {
  const previousPageId = context?.page?.pageId ?? null;
  const previousTabId = context?.tab?.id ?? null;
  context = nextContext;
  pageTitle.textContent = context.tab.title || context.page.normalizedUrl;

  if (selectedPage?.pageId === context.page.pageId) {
    clearSelectedPageState();
  }

  if (
    !options.force &&
    previousPageId === context.page.pageId &&
    previousTabId === context.tab.id &&
    currentPage
  ) {
    renderPagePicker();
    renderSelectedPagePanel();
    return;
  }

  clearCurrentPageState();
  setLoading("Loading highlights...");
  subscribeToCurrentPage();
  renderPagePicker();
  renderSelectedPagePanel();

  if (context.inviteToken) {
    await acceptInvite(context.inviteToken);
  }
}

async function handlePageSelection(value) {
  if (!value) {
    return;
  }

  await loadSavedPage(value);
}

async function loadSavedPage(pageId, options = {}) {
  await runSidebarAction("Loading saved page...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.getPageHighlights,
      source: "sidebar",
      pageId
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Saved page could not be loaded");
    }

    if (result.page?.pageId === context?.page?.pageId) {
      clearSelectedPageState();
      return;
    }

    if (!result.page?.pageId || !result.page?.normalizedUrl) {
      clearSelectedPageState();
      return;
    }

    if ((result.highlights ?? []).length === 0) {
      clearSelectedPageState();
      await loadSavedPages({ silent: true });
      return;
    }

    selectedPage = result.page;
    selectedHighlights = result.highlights ?? [];
    renderPagePicker();
    renderSelectedPagePanel();
  }, options);
}

async function refreshHighlights() {
  await runSidebarAction("Refreshing highlights...", async () => {
    const selectedPageId = selectedPage?.pageId ?? null;

    await loadSavedPages({ silent: true });
    await applyActiveContext(context, { force: true });

    if (selectedPageId && selectedPageId !== context?.page?.pageId) {
      await loadSavedPage(selectedPageId, { silent: true });
    }

    feedback.textContent = "All page highlights refreshed and reloaded.";
  });
}

async function togglePagesMenu() {
  if (!pagesMenu || !pagesButton) {
    return;
  }

  const shouldOpen = pagesMenu.hidden;

  if (shouldOpen) {
    await loadSavedPages();
  }

  pagesMenu.hidden = !shouldOpen;
  pagesButton.setAttribute("aria-expanded", String(shouldOpen));
  pagesControl?.classList.toggle("sidebar__pages-control--open", shouldOpen);
}

function closePagesMenu() {
  if (!pagesMenu || !pagesButton) {
    return;
  }

  pagesMenu.hidden = true;
  pagesButton.setAttribute("aria-expanded", "false");
  pagesControl?.classList.remove("sidebar__pages-control--open");
}

async function copyInviteLink() {
  await runSidebarAction("Copying invite link...", async () => {
    const pageUrl = currentPage?.normalizedUrl ?? context?.tab?.url;

    if (!pageUrl) {
      throw new Error("No page is available to share");
    }

    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.sharePage,
      source: "sidebar",
      pageUrl
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Invite link could not be created");
    }

    currentPage = result.page;
    await navigator.clipboard.writeText(result.inviteLink);
    feedback.textContent = "Invite link copied.";
  });
}

async function selectHighlight(highlightId, shouldScroll) {
  activeHighlightId = highlightId;
  renderHighlightList();

  if (!shouldScroll || currentPage?.pageId !== context?.page?.pageId) {
    return;
  }

  const result = await sendRuntimeMessage({
    type: MESSAGE_TYPES.scrollToHighlight,
    source: "sidebar",
    tabId: context.tab.id,
    highlightId
  });

  if (!result?.ok) {
    setError(result?.error ?? "Highlight is not available on the page");
  }
}

async function toggleHighlightComments(highlightId) {
  if (!highlightId || !currentPage) {
    setError("Select a highlight before opening comments");
    return;
  }

  editingCommentId = null;
  expandedHighlightId = expandedHighlightId === highlightId ? null : highlightId;
  renderHighlightList();

  if (!expandedHighlightId) {
    return;
  }

  connectToBackground();
  port.postMessage({
    type: MESSAGE_TYPES.subscribeComments,
    pageId: currentPage.pageId,
    highlightId
  });
}

async function handleCommentAction(actionButton) {
  const card = actionButton.closest("[data-highlight-card]");
  const highlightId = card?.dataset.highlightCard;

  if (!card || !highlightId || !currentPage) {
    return;
  }

  const action = actionButton.dataset.commentAction;

  if (action === "save-new") {
    await addComment(highlightId, card);
    return;
  }

  if (action === "cancel-new") {
    card.querySelector("[data-comment-input]").value = "";
    return;
  }

  if (action === "edit") {
    editingCommentId = actionButton.dataset.commentId;
    renderHighlightList();
    return;
  }

  if (action === "cancel-edit") {
    editingCommentId = null;
    renderHighlightList();
    return;
  }

  if (action === "save-edit") {
    await updateComment(highlightId, actionButton.dataset.commentId, card);
    return;
  }

  if (action === "delete") {
    await deleteComment(highlightId, actionButton.dataset.commentId);
  }
}

async function addComment(highlightId, card) {
  const input = card.querySelector("[data-comment-input]");
  const body = input.value.trim();

  if (!body) {
    setError("Comment cannot be empty");
    return;
  }

  await runSidebarAction("Saving comment...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.addComment,
      source: "sidebar",
      payload: {
        pageId: currentPage.pageId,
        highlightId,
        body
      }
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Comment could not be added");
    }

    input.value = "";
  });
}

async function updateComment(highlightId, commentId, card) {
  const input = card.querySelector(`[data-edit-comment-id="${commentId}"]`);
  const body = input.value.trim();

  if (!body) {
    setError("Comment cannot be empty");
    return;
  }

  await runSidebarAction("Updating comment...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.updateComment,
      source: "sidebar",
      payload: {
        pageId: currentPage.pageId,
        highlightId,
        commentId,
        body
      }
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Comment could not be updated");
    }

    editingCommentId = null;
  });
}

async function deleteComment(highlightId, commentId) {
  await runSidebarAction("Deleting comment...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.deleteComment,
      source: "sidebar",
      payload: {
        pageId: currentPage.pageId,
        highlightId,
        commentId
      }
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Comment could not be deleted");
    }
  });
}

async function handleHighlightAction(actionButton) {
  const highlightId = actionButton.dataset.highlightId;
  const action = actionButton.dataset.highlightAction;

  if (action === "delete") {
    await deleteHighlight(highlightId);
  }
}

async function deleteHighlight(highlightId) {
  if (!highlightId || !currentPage) {
    setError("No highlight is selected");
    return;
  }

  await runSidebarAction("Deleting highlight...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.deleteHighlight,
      source: "sidebar",
      payload: {
        pageId: currentPage.pageId,
        highlightId,
        tabId:
          currentPage.pageId === context?.page?.pageId ? context?.tab?.id ?? null : null
      }
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Highlight could not be deleted");
    }

    currentHighlights = currentHighlights.filter(
      (highlight) => highlight.id !== highlightId
    );
    commentsByHighlightId.delete(highlightId);

    if (activeHighlightId === highlightId) {
      activeHighlightId = null;
    }

    if (expandedHighlightId === highlightId) {
      expandedHighlightId = null;
    }

    editingCommentId = null;
    renderHighlightList();
    feedback.textContent = "Highlight deleted.";
  });
}

function renderHighlightList() {
  highlightList.textContent = "";
  feedback.textContent = "";

  if (currentHighlights.length === 0) {
    emptyState.hidden = false;
    emptyState.textContent = "Highlight something to get started";
    return;
  }

  emptyState.hidden = true;

  for (const highlight of currentHighlights) {
    highlightList.append(createHighlightCard(highlight));
  }
}

function createHighlightCard(highlight) {
  const item = document.createElement("li");
  const row = document.createElement("div");
  const mainButton = document.createElement("button");
  const quote = document.createElement("span");
  const meta = document.createElement("span");
  const commentToggle = createIconButton("comment", "Comments");
  const deleteButton = createIconButton("trash", "Delete highlight");
  const comments = commentsByHighlightId.get(highlight.id) ?? [];

  item.className = "sidebar__highlight-card";
  item.dataset.highlightCard = highlight.id;
  row.className = "sidebar__highlight-row";

  mainButton.className = "sidebar__highlight-button";
  mainButton.type = "button";
  mainButton.dataset.highlightId = highlight.id;
  mainButton.setAttribute(
    "aria-current",
    activeHighlightId === highlight.id ? "true" : "false"
  );

  quote.className = "sidebar__quote";
  quote.textContent = highlight.text;
  meta.className = "sidebar__meta";
  meta.textContent = new Date(highlight.createdAt).toLocaleString();

  commentToggle.classList.add("sidebar__comment-toggle");
  commentToggle.dataset.commentToggle = highlight.id;
  commentToggle.append(createCommentCount(comments.length));
  deleteButton.classList.add("sidebar__highlight-delete");
  deleteButton.dataset.highlightAction = "delete";
  deleteButton.dataset.highlightId = highlight.id;

  mainButton.append(quote, meta);
  row.append(mainButton, commentToggle, deleteButton);
  item.append(row);

  if (expandedHighlightId === highlight.id) {
    item.append(createCommentsSection(highlight, comments));
  }

  return item;
}

function createCommentsSection(highlight, comments) {
  const section = document.createElement("div");
  const list = document.createElement("ul");
  const form = document.createElement("div");
  const input = document.createElement("textarea");
  const actions = document.createElement("div");
  const saveButton = createIconButton("save", "Save comment");
  const cancelButton = createIconButton("x", "Cancel");

  section.className = "sidebar__comments";
  list.className = "sidebar__comment-list";

  if (comments.length === 0) {
    const empty = document.createElement("p");
    empty.className = "sidebar__empty";
    empty.textContent = "No comments yet.";
    section.append(empty);
  }

  for (const comment of comments) {
    list.append(createCommentItem(highlight.id, comment));
  }

  form.className = "sidebar__comment-form";
  input.className = "sidebar__textarea";
  input.dataset.commentInput = highlight.id;
  input.rows = 2;
  input.placeholder = "Add a comment";
  actions.className = "sidebar__inline-actions";
  saveButton.dataset.commentAction = "save-new";
  cancelButton.dataset.commentAction = "cancel-new";

  actions.append(saveButton, cancelButton);
  form.append(input, actions);
  section.append(list, form);

  return section;
}

function createCommentItem(highlightId, comment) {
  const item = document.createElement("li");
  const body = document.createElement("p");
  const meta = document.createElement("p");
  const actions = document.createElement("div");

  item.className = "sidebar__comment";

  if (editingCommentId === comment.id) {
    const input = document.createElement("textarea");
    const saveButton = createIconButton("save", "Save changes");
    const cancelButton = createIconButton("x", "Cancel edit");

    input.className = "sidebar__textarea";
    input.dataset.editCommentId = comment.id;
    input.rows = 2;
    input.value = comment.body;
    actions.className = "sidebar__inline-actions";
    saveButton.dataset.commentAction = "save-edit";
    saveButton.dataset.commentId = comment.id;
    cancelButton.dataset.commentAction = "cancel-edit";
    cancelButton.dataset.commentId = comment.id;

    actions.append(saveButton, cancelButton);
    item.append(input, actions);
    return item;
  }

  body.className = "sidebar__comment-body";
  body.textContent = comment.body;
  meta.className = "sidebar__meta";
  meta.textContent = new Date(comment.updatedAt ?? comment.createdAt).toLocaleString();
  actions.className = "sidebar__inline-actions";

  const editButton = createIconButton("edit", "Edit comment");
  const deleteButton = createIconButton("trash", "Delete comment");

  editButton.dataset.commentAction = "edit";
  editButton.dataset.commentId = comment.id;
  editButton.dataset.highlightId = highlightId;
  deleteButton.dataset.commentAction = "delete";
  deleteButton.dataset.commentId = comment.id;
  deleteButton.dataset.highlightId = highlightId;

  actions.append(editButton, deleteButton);
  item.append(body, meta, actions);

  return item;
}

async function loadSavedPages(options = {}) {
  await runSidebarAction("Loading pages...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.listSavedPages,
      source: "sidebar"
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Pages could not be loaded");
    }

    savedPages = result.pages ?? [];

    if (selectedPage && !hasAvailableSavedPage(selectedPage.pageId)) {
      selectedPage = null;
      selectedHighlights = [];
    }

    renderPagePicker();
    renderSelectedPagePanel();
  }, options);
}

async function closeSelectedPagePanel() {
  clearSelectedPageState();
}

function renderPagePicker() {
  if (!pageOptions) {
    return;
  }

  const additionalPages = savedPages.filter(
    (page) => page.pageId !== context?.page?.pageId
  );

  pageOptions.textContent = "";

  for (const page of additionalPages) {
    pageOptions.append(
      createPageOption(
        page.pageId,
        getPageLabel(page),
        selectedPage?.pageId ?? null
      )
    );
  }

  pagesEmpty.hidden = additionalPages.length > 0;
}

function hasAvailableSavedPage(pageId) {
  return savedPages.some(
    (page) => page.pageId !== context?.page?.pageId && page.pageId === pageId
  );
}

function createPageOption(value, label, currentValue) {
  const option = document.createElement("button");
  const title = document.createElement("span");

  option.className = "sidebar__page-option";
  option.type = "button";
  option.dataset.pageOption = value;
  option.setAttribute("aria-current", value === currentValue ? "true" : "false");
  option.title = label;

  title.className = "sidebar__page-option-title";
  title.textContent = label;

  option.append(title);
  return option;
}

function renderSelectedPagePanel() {
  if (!pagesPanel || !selectedHighlightList || !selectedPageEmpty) {
    return;
  }

  selectedHighlightList.textContent = "";

  if (
    !selectedPage ||
    !selectedPage.pageId ||
    !selectedPage.normalizedUrl ||
    selectedHighlights.length === 0
  ) {
    pagesPanel.hidden = true;
    selectedPageEmpty.hidden = false;
    return;
  }

  pagesPanel.hidden = false;
  selectedPageEmpty.hidden = selectedHighlights.length > 0;

  for (const highlight of selectedHighlights) {
    selectedHighlightList.append(createSelectedHighlightCard(highlight));
  }
}

async function acceptInvite(inviteToken) {
  const result = await sendRuntimeMessage({
    type: MESSAGE_TYPES.acceptInvite,
    source: "sidebar",
    inviteToken
  });

  if (!result?.ok) {
    throw new Error(result?.error ?? "Invite could not be accepted");
  }

  currentPage = result.page;
}

async function runSidebarAction(pendingMessage, action, options = {}) {
  if (!options.silent) {
    feedback.textContent = pendingMessage;
  }

  try {
    await action();

    if (!options.silent && feedback.textContent === pendingMessage) {
      feedback.textContent = "";
    }
  } catch (error) {
    setError(error.message);
  }
}

function setLoading(message) {
  feedback.textContent = "";
  emptyState.hidden = false;
  emptyState.textContent = message;
}

function setError(message) {
  feedback.textContent = message;
}

function clearCurrentPageState() {
  commentsByHighlightId = new Map();
  currentHighlights = [];
  currentPage = null;
  editingCommentId = null;
  expandedHighlightId = null;
  activeHighlightId = null;
  highlightList.textContent = "";
  renderHighlightList();
}

function clearSelectedPageState() {
  closePagesMenu();
  selectedPage = null;
  selectedHighlights = [];
  renderPagePicker();
  renderSelectedPagePanel();
}

function createCommentCount(count) {
  const badge = document.createElement("span");
  badge.className = "sidebar__comment-count";
  badge.textContent = String(count);
  return badge;
}

function createIconButton(iconName, label) {
  const button = document.createElement("button");
  button.className = "sidebar__icon-button";
  button.type = "button";
  button.title = label;
  button.setAttribute("aria-label", label);
  button.append(createIcon(iconName));
  return button;
}

function createSelectedHighlightCard(highlight) {
  const item = document.createElement("li");
  const row = document.createElement("div");
  const content = document.createElement("div");
  const actions = document.createElement("div");
  const openButton = createIconButton("external", "Open page in new tab");
  const quote = document.createElement("p");
  const meta = document.createElement("p");
  const deleteButton = createIconButton("trash", "Delete highlight");

  item.className = "sidebar__highlight-card";
  row.className = "sidebar__selected-highlight-row";
  content.className = "sidebar__selected-highlight-content";
  actions.className = "sidebar__selected-highlight-actions";
  quote.className = "sidebar__quote";
  quote.textContent = highlight.text;
  meta.className = "sidebar__meta";
  meta.textContent = new Date(highlight.createdAt).toLocaleString();
  openButton.classList.add("sidebar__selected-highlight-open");
  openButton.dataset.selectedHighlightAction = "open";
  deleteButton.classList.add("sidebar__highlight-delete");
  deleteButton.dataset.selectedHighlightAction = "delete";
  deleteButton.dataset.highlightId = highlight.id;

  content.append(quote, meta);
  actions.append(openButton, deleteButton);
  row.append(content, actions);
  item.append(row);

  return item;
}

function createIcon(name) {
  const svg = document.createElementNS(SVG_NAMESPACE, "svg");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("viewBox", "0 0 24 24");

  for (const pathData of getIconPaths(name)) {
    const path = document.createElementNS(SVG_NAMESPACE, "path");
    path.setAttribute("d", pathData);
    svg.append(path);
  }

  return svg;
}

function getIconPaths(name) {
  const icons = {
    comment: [
      "M21 15a4 4 0 0 1-4 4H8l-5 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z"
    ],
    edit: [
      "M12 20h9",
      "M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"
    ],
    save: ["M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z", "M17 21v-8H7v8", "M7 3v5h8"],
    trash: ["M3 6h18", "M8 6V4h8v2", "M19 6l-1 14H6L5 6"],
    external: ["M14 5h5v5", "M10 14 19 5", "M19 14v5H5V5h5"],
    x: ["M18 6 6 18", "M6 6l12 12"]
  };

  return icons[name] ?? icons.comment;
}

async function deleteSelectedHighlight(highlightId) {
  if (!highlightId || !selectedPage) {
    setError("No highlight is selected");
    return;
  }

  await runSidebarAction("Deleting highlight...", async () => {
    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.deleteHighlight,
      source: "sidebar",
      payload: {
        pageId: selectedPage.pageId,
        highlightId
      }
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Highlight could not be deleted");
    }

    selectedHighlights = selectedHighlights.filter(
      (highlight) => highlight.id !== highlightId
    );

    if (selectedHighlights.length === 0) {
      clearSelectedPageState();
    } else {
      renderSelectedPagePanel();
    }

    await loadSavedPages({ silent: true });
    feedback.textContent = "Highlight deleted.";
  });
}

function openSelectedPageInNewTab() {
  const pageUrl = selectedPage?.normalizedUrl;

  if (!pageUrl) {
    return;
  }

  try {
    chrome.tabs.create({ url: pageUrl });
  } catch {
    window.open(pageUrl, "_blank", "noopener,noreferrer");
  }
}

function getPageLabel(page) {
  try {
    const url = new URL(page.normalizedUrl);
    const lastSegment = url.pathname.split("/").filter(Boolean).at(-1);
    const candidate = lastSegment || url.hostname.replace(/^www\./i, "");
    const readableLabel = decodeURIComponent(candidate)
      .replace(/\.[a-z0-9]+$/i, "")
      .replace(/[-_]+/g, " ")
      .trim();

    return readableLabel || candidate;
  } catch {
    return page.normalizedUrl;
  }
}
