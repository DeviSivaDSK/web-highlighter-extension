export const DEFAULT_CONTEXT_LENGTH = 80;

const IGNORED_SELECTION_SELECTOR = [
  "[data-web-highlighter-root]",
  "input",
  "textarea",
  "select",
  "option",
  "script",
  "style",
  "noscript"
].join(",");

export function buildAnchorFromTextSnapshot(
  text,
  startOffset,
  endOffset,
  options = {}
) {
  assertOffsetRange(text, startOffset, endOffset);

  const contextLength = options.contextLength ?? DEFAULT_CONTEXT_LENGTH;

  return {
    startOffset,
    endOffset,
    quote: text.slice(startOffset, endOffset),
    contextBefore: text.slice(Math.max(0, startOffset - contextLength), startOffset),
    contextAfter: text.slice(endOffset, endOffset + contextLength)
  };
}

export function buildAnchorFromTextParts(
  textParts,
  startPartIndex,
  startPartOffset,
  endPartIndex,
  endPartOffset,
  options = {}
) {
  const startOffset =
    sumTextParts(textParts.slice(0, startPartIndex)) + startPartOffset;
  const endOffset = sumTextParts(textParts.slice(0, endPartIndex)) + endPartOffset;

  return buildAnchorFromTextSnapshot(
    textParts.join(""),
    startOffset,
    endOffset,
    options
  );
}

export function buildAnchorFromRange(range, options = {}) {
  const root = options.root ?? range.commonAncestorContainer.ownerDocument.body;
  const snapshot = getTextSnapshot(root);
  const startOffset = getRangeBoundaryOffset(snapshot.parts, range.startContainer, range.startOffset);
  const endOffset = getRangeBoundaryOffset(snapshot.parts, range.endContainer, range.endOffset);
  const orderedStart = Math.min(startOffset, endOffset);
  const orderedEnd = Math.max(startOffset, endOffset);

  return buildAnchorFromTextSnapshot(snapshot.text, orderedStart, orderedEnd, {
    contextLength: options.contextLength
  });
}

export function getTextSnapshot(root) {
  const textNodes = getSelectableTextNodes(root);
  const parts = [];
  let text = "";

  for (const node of textNodes) {
    const nodeText = node.nodeValue ?? "";
    const startOffset = text.length;
    text += nodeText;
    parts.push({
      node,
      startOffset,
      endOffset: text.length,
      text: nodeText
    });
  }

  return { text, parts };
}

export function getSelectionRectangle(range) {
  const rects = [...range.getClientRects()];
  const rect =
    rects.find((item) => item.width > 0 && item.height > 0) ??
    range.getBoundingClientRect();

  return {
    top: rect.top,
    right: rect.right,
    bottom: rect.bottom,
    left: rect.left,
    width: rect.width,
    height: rect.height
  };
}

export function isIgnoredSelectionNode(node) {
  const element = node.nodeType === 1 ? node : node.parentElement;

  return Boolean(element?.closest?.(IGNORED_SELECTION_SELECTOR));
}

function getSelectableTextNodes(root) {
  const document = root.ownerDocument;
  const nodeFilter = document.defaultView.NodeFilter;
  const walker = document.createTreeWalker(root, nodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || node.nodeValue.trim() === "") {
        return nodeFilter.FILTER_REJECT;
      }

      if (isIgnoredSelectionNode(node)) {
        return nodeFilter.FILTER_REJECT;
      }

      return nodeFilter.FILTER_ACCEPT;
    }
  });
  const nodes = [];

  while (walker.nextNode()) {
    nodes.push(walker.currentNode);
  }

  return nodes;
}

function getRangeBoundaryOffset(parts, container, offset) {
  const directPart = parts.find((part) => part.node === container);

  if (directPart) {
    return directPart.startOffset + offset;
  }

  const element = container.nodeType === 1 ? container : container.parentElement;

  if (!element) {
    return 0;
  }

  const childAtOffset = element.childNodes[offset] ?? null;
  const childPart = childAtOffset
    ? parts.find((part) => childAtOffset.contains?.(part.node))
    : null;

  if (childPart) {
    return childPart.startOffset;
  }

  const containingPart = [...parts]
    .reverse()
    .find((part) => element.contains?.(part.node));

  return containingPart?.endOffset ?? 0;
}

function assertOffsetRange(text, startOffset, endOffset) {
  if (!Number.isInteger(startOffset) || !Number.isInteger(endOffset)) {
    throw new TypeError("Anchor offsets must be integers");
  }

  if (startOffset < 0 || endOffset < startOffset || endOffset > text.length) {
    throw new RangeError("Anchor offsets must fit inside the text snapshot");
  }
}

function sumTextParts(parts) {
  return parts.reduce((length, part) => length + part.length, 0);
}
