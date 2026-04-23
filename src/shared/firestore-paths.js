export const COLLECTION_PATHS = Object.freeze({
  invites: "invites",
  pages: "pages",
  users: "users"
});

function cleanPathSegment(value, name) {
  if (typeof value !== "string" || value.trim() === "") {
    throw new TypeError(`${name} must be a non-empty string`);
  }

  if (value.includes("/")) {
    throw new TypeError(`${name} must not contain "/"`);
  }

  return value;
}

export function userPath(userId) {
  return `${COLLECTION_PATHS.users}/${cleanPathSegment(userId, "userId")}`;
}

export function pagePath(pageId) {
  return `${COLLECTION_PATHS.pages}/${cleanPathSegment(pageId, "pageId")}`;
}

export function pageCollaboratorsPath(pageId) {
  return `${pagePath(pageId)}/collaborators`;
}

export function pageCollaboratorPath(pageId, userId) {
  return `${pageCollaboratorsPath(pageId)}/${cleanPathSegment(userId, "userId")}`;
}

export function pageHighlightsPath(pageId) {
  return `${pagePath(pageId)}/highlights`;
}

export function highlightPath(pageId, highlightId) {
  return `${pageHighlightsPath(pageId)}/${cleanPathSegment(
    highlightId,
    "highlightId"
  )}`;
}

export function highlightCommentsPath(pageId, highlightId) {
  return `${highlightPath(pageId, highlightId)}/comments`;
}

export function highlightCommentPath(pageId, highlightId, commentId) {
  return `${highlightCommentsPath(pageId, highlightId)}/${cleanPathSegment(
    commentId,
    "commentId"
  )}`;
}

export function invitePath(inviteToken) {
  return `${COLLECTION_PATHS.invites}/${cleanPathSegment(
    inviteToken,
    "inviteToken"
  )}`;
}
