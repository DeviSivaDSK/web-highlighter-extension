import { getTextSnapshot } from "./anchor.js";

export const HIGHLIGHT_MARK_CLASS = "web-highlighter-mark";
export const HIGHLIGHT_MARK_ACTIVE_CLASS = "web-highlighter-mark--active";
export const HIGHLIGHT_MARK_SYNC_FAILED_CLASS =
  "web-highlighter-mark--sync-failed";
export const HIGHLIGHT_ID_ATTRIBUTE = "data-web-highlighter-id";

export function renderHighlight(root, highlight) {
  if (!root || hasRenderedHighlight(root, highlight.id)) {
    return [];
  }

  const snapshot = getTextSnapshot(root);
  const offsets = resolveAnchorOffsets(snapshot.text, highlight.anchor);

  if (!offsets) {
    return [];
  }

  const segments = createHighlightSegments(
    snapshot.parts,
    offsets.startOffset,
    offsets.endOffset
  );
  const marks = [];

  for (const segment of segments.reverse()) {
    const mark = wrapTextNodeSegment(segment, highlight);

    if (mark) {
      marks.unshift(mark);
    }
  }

  return marks;
}

export function renderHighlights(root, highlights) {
  return highlights.flatMap((highlight) => renderHighlight(root, highlight));
}

export function reconcileRenderedHighlights(root, highlights) {
  const highlightIds = new Set(highlights.map((highlight) => highlight.id));

  for (const mark of root.querySelectorAll(`.${HIGHLIGHT_MARK_CLASS}`)) {
    if (!highlightIds.has(mark.getAttribute(HIGHLIGHT_ID_ATTRIBUTE))) {
      unwrapMark(mark);
    }
  }

  return renderHighlights(root, highlights);
}

export function attachHighlightClickHandler(root, callback) {
  const handleClick = (event) => {
    const highlightId = getHighlightIdFromEventTarget(event.target);

    if (!highlightId) {
      return;
    }

    setActiveHighlight(root, highlightId);
    callback(highlightId, event);
  };

  const handleKeyDown = (event) => {
    if (event.key !== "Enter" && event.key !== " ") {
      return;
    }

    const highlightId = getHighlightIdFromEventTarget(event.target);

    if (!highlightId) {
      return;
    }

    event.preventDefault();
    setActiveHighlight(root, highlightId);
    callback(highlightId, event);
  };

  root.addEventListener("click", handleClick);
  root.addEventListener("keydown", handleKeyDown);

  return () => {
    root.removeEventListener("click", handleClick);
    root.removeEventListener("keydown", handleKeyDown);
  };
}

export function setActiveHighlight(root, highlightId) {
  for (const mark of root.querySelectorAll(`.${HIGHLIGHT_MARK_CLASS}`)) {
    mark.classList.toggle(
      HIGHLIGHT_MARK_ACTIVE_CLASS,
      mark.getAttribute(HIGHLIGHT_ID_ATTRIBUTE) === highlightId
    );
  }
}

export function markHighlightSyncFailed(root, highlightId) {
  for (const mark of findRenderedHighlightMarks(root, highlightId)) {
    mark.classList.add(HIGHLIGHT_MARK_SYNC_FAILED_CLASS);
    mark.setAttribute("aria-label", "Highlight sync failed");
  }
}

export function scrollToHighlight(root, highlightId) {
  const mark = findRenderedHighlightMarks(root, highlightId)[0] ?? null;

  if (!mark) {
    return false;
  }

  setActiveHighlight(root, highlightId);
  mark.scrollIntoView({
    behavior: "smooth",
    block: "center",
    inline: "nearest"
  });
  mark.focus({ preventScroll: true });

  return true;
}

export function getHighlightIdFromEventTarget(target) {
  const mark = target?.closest?.(`.${HIGHLIGHT_MARK_CLASS}`);

  return mark?.getAttribute(HIGHLIGHT_ID_ATTRIBUTE) ?? null;
}

export function hasRenderedHighlight(root, highlightId) {
  return findRenderedHighlightMarks(root, highlightId).length > 0;
}

export function resolveAnchorOffsets(text, anchor) {
  if (text.slice(anchor.startOffset, anchor.endOffset) === anchor.quote) {
    return {
      startOffset: anchor.startOffset,
      endOffset: anchor.endOffset
    };
  }

  const contextMatch = `${anchor.contextBefore}${anchor.quote}${anchor.contextAfter}`;
  const contextIndex =
    contextMatch.length > anchor.quote.length ? text.indexOf(contextMatch) : -1;

  if (contextIndex >= 0) {
    const startOffset = contextIndex + anchor.contextBefore.length;

    return {
      startOffset,
      endOffset: startOffset + anchor.quote.length
    };
  }

  const quoteIndex = text.indexOf(anchor.quote);

  if (quoteIndex >= 0) {
    return {
      startOffset: quoteIndex,
      endOffset: quoteIndex + anchor.quote.length
    };
  }

  return null;
}

export function createHighlightSegments(parts, startOffset, endOffset) {
  return parts
    .map((part) => {
      const segmentStart = Math.max(startOffset, part.startOffset);
      const segmentEnd = Math.min(endOffset, part.endOffset);

      if (segmentEnd <= segmentStart) {
        return null;
      }

      return {
        node: part.node,
        startOffset: segmentStart - part.startOffset,
        endOffset: segmentEnd - part.startOffset
      };
    })
    .filter(Boolean);
}

function wrapTextNodeSegment(segment, highlight) {
  const node = segment.node;
  const document = node.ownerDocument;
  const range = document.createRange();
  const mark = document.createElement("mark");

  mark.className = HIGHLIGHT_MARK_CLASS;
  mark.setAttribute(HIGHLIGHT_ID_ATTRIBUTE, highlight.id);
  mark.setAttribute("data-web-highlighter-color", highlight.color ?? "yellow");
  mark.setAttribute("role", "button");
  mark.tabIndex = 0;

  range.setStart(node, segment.startOffset);
  range.setEnd(node, segment.endOffset);
  range.surroundContents(mark);
  range.detach();

  return mark;
}

function findRenderedHighlightMarks(root, highlightId) {
  return [...root.querySelectorAll(`.${HIGHLIGHT_MARK_CLASS}`)].filter(
    (mark) => mark.getAttribute(HIGHLIGHT_ID_ATTRIBUTE) === highlightId
  );
}

function unwrapMark(mark) {
  const parent = mark.parentNode;

  if (!parent) {
    return;
  }

  while (mark.firstChild) {
    parent.insertBefore(mark.firstChild, mark);
  }

  mark.remove();
  parent.normalize();
}
