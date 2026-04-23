export const TOOLBAR_ROOT_ATTRIBUTE = "data-web-highlighter-root";

const VIEWPORT_MARGIN = 8;
const DEFAULT_TOOLBAR_SIZE = {
  width: 132,
  height: 38
};

export function createFloatingToolbar(document, callbacks = {}) {
  const root = document.createElement("div");
  const highlightButton = document.createElement("button");
  const status = document.createElement("span");

  root.className = "web-highlighter-toolbar";
  root.setAttribute(TOOLBAR_ROOT_ATTRIBUTE, "toolbar");
  root.hidden = true;

  highlightButton.className = "web-highlighter-toolbar__button";
  highlightButton.type = "button";
  highlightButton.textContent = "Highlight";

  status.className = "web-highlighter-toolbar__status";
  status.setAttribute("role", "status");

  root.append(highlightButton, status);
  document.body.append(root);

  highlightButton.addEventListener("click", () => {
    callbacks.onHighlight?.();
  });

  return {
    element: root,
    hide() {
      root.hidden = true;
      status.textContent = "";
      status.dataset.tone = "";
    },
    show(rect) {
      const toolbarSize = readToolbarSize(root);
      const position = getToolbarPosition(rect, getViewportSize(document), toolbarSize);

      root.style.left = `${position.left}px`;
      root.style.top = `${position.top}px`;
      root.hidden = false;
    },
    showStatus(message, tone = "neutral") {
      status.textContent = message;
      status.dataset.tone = tone;
      root.hidden = false;
    },
    destroy() {
      root.remove();
    }
  };
}

export function getToolbarPosition(
  selectionRect,
  viewport,
  toolbarSize = DEFAULT_TOOLBAR_SIZE
) {
  const centeredLeft =
    selectionRect.left + selectionRect.width / 2 - toolbarSize.width / 2;
  const left = clamp(
    centeredLeft,
    VIEWPORT_MARGIN,
    viewport.width - toolbarSize.width - VIEWPORT_MARGIN
  );
  const preferredTop = selectionRect.top - toolbarSize.height - VIEWPORT_MARGIN;
  const top =
    preferredTop >= VIEWPORT_MARGIN
      ? preferredTop
      : Math.min(
          selectionRect.bottom + VIEWPORT_MARGIN,
          viewport.height - toolbarSize.height - VIEWPORT_MARGIN
        );

  return {
    left: Math.round(left),
    top: Math.round(Math.max(VIEWPORT_MARGIN, top))
  };
}

function getViewportSize(document) {
  return {
    width: document.defaultView.innerWidth,
    height: document.defaultView.innerHeight
  };
}

function readToolbarSize(element) {
  return {
    width: element.offsetWidth || DEFAULT_TOOLBAR_SIZE.width,
    height: element.offsetHeight || DEFAULT_TOOLBAR_SIZE.height
  };
}

function clamp(value, min, max) {
  if (max < min) {
    return min;
  }

  return Math.min(Math.max(value, min), max);
}
