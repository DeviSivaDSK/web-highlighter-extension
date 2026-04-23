/**
 * @typedef {Object} HighlightAnchor
 * @property {number} startOffset
 * @property {number} endOffset
 * @property {string} quote
 * @property {string} contextBefore
 * @property {string} contextAfter
 */

/**
 * @typedef {Object} Highlight
 * @property {string} id
 * @property {string} pageId
 * @property {string} text
 * @property {HighlightAnchor} anchor
 * @property {string} createdBy
 * @property {string} createdAt
 * @property {string} color
 */

/**
 * @typedef {Object} PageCollaboration
 * @property {string} pageId
 * @property {string} normalizedUrl
 * @property {string} ownerId
 * @property {string[]} collaborators
 * @property {string | null} inviteToken
 * @property {string} createdAt
 * @property {string} updatedAt
 */

/**
 * @typedef {Object} HighlightComment
 * @property {string} id
 * @property {string} highlightId
 * @property {string} pageId
 * @property {string} body
 * @property {string} authorId
 * @property {string} createdAt
 * @property {string} updatedAt
 */

export const HIGHLIGHT_COLORS = Object.freeze({
  yellow: "yellow",
  green: "green",
  blue: "blue",
  pink: "pink"
});

export function createIsoTimestamp(date = new Date()) {
  return date.toISOString();
}
