import { createIsoTimestamp } from "./types.js";
import {
  highlightCommentPath,
  highlightCommentsPath,
  highlightPath,
  invitePath,
  pageCollaboratorPath,
  pageCollaboratorsPath,
  pageHighlightsPath,
  pagePath
} from "./firestore-paths.js";
import { getPageIdentity } from "./url.js";

const REQUIRED_ADAPTER_METHODS = [
  "deleteDocument",
  "listenCollection",
  "listDocuments",
  "readDocument",
  "setDocument"
];

export function createFirestoreRepository(adapter) {
  assertRepositoryAdapter(adapter);

  return {
    createHighlight(input) {
      return createHighlight(adapter, input);
    },
    createComment(input) {
      return createComment(adapter, input);
    },
    createOrReuseInvite(input) {
      return createOrReuseInvite(adapter, input);
    },
    addCollaborator(pageId, collaborator) {
      return addCollaborator(adapter, pageId, collaborator);
    },
    deleteHighlight(pageId, highlightId) {
      return deleteHighlight(adapter, pageId, highlightId);
    },
    deleteComment(pageId, highlightId, commentId) {
      return adapter.deleteDocument(
        highlightCommentPath(pageId, highlightId, commentId)
      );
    },
    deletePageData(pageId) {
      return deletePageData(adapter, pageId);
    },
    findOrCreatePage(input) {
      return findOrCreatePage(adapter, input);
    },
    getHighlight(pageId, highlightId) {
      return adapter.readDocument(highlightPath(pageId, highlightId));
    },
    getInvite(inviteToken) {
      return adapter.readDocument(invitePath(inviteToken));
    },
    getPage(pageId) {
      return adapter.readDocument(pagePath(pageId));
    },
    listInvites() {
      return adapter.listDocuments("invites");
    },
    listComments(pageId, highlightId) {
      return adapter.listDocuments(highlightCommentsPath(pageId, highlightId));
    },
    listCollaborators(pageId) {
      return adapter.listDocuments(pageCollaboratorsPath(pageId));
    },
    listHighlights(pageId) {
      return adapter.listDocuments(pageHighlightsPath(pageId));
    },
    listPages() {
      return adapter.listDocuments("pages");
    },
    listenToComments(pageId, highlightId, callback) {
      return adapter.listenCollection(
        highlightCommentsPath(pageId, highlightId),
        callback
      );
    },
    listenToHighlights(pageId, callback) {
      return adapter.listenCollection(pageHighlightsPath(pageId), callback);
    },
    updatePage(pageId, updates) {
      return updatePage(adapter, pageId, updates);
    },
    updateComment(pageId, highlightId, commentId, updates) {
      return updateComment(adapter, pageId, highlightId, commentId, updates);
    }
  };
}

export function createInMemoryFirestoreAdapter(seedDocuments = {}) {
  const documents = new Map();
  const listeners = new Map();

  for (const [path, document] of Object.entries(seedDocuments)) {
    documents.set(path, clone(document));
  }

  function notify(collectionPath) {
    const callbacks = listeners.get(collectionPath) ?? new Set();
    const collectionDocuments = listDocuments(collectionPath);

    for (const callback of callbacks) {
      callback(collectionDocuments);
    }
  }

  function listDocuments(collectionPath) {
    const prefix = `${collectionPath}/`;

    return [...documents.entries()]
      .filter(([path]) => {
        const relativePath = path.slice(prefix.length);
        return path.startsWith(prefix) && !relativePath.includes("/");
      })
      .map(([, document]) => clone(document))
      .sort((left, right) =>
        String(left.createdAt ?? "").localeCompare(String(right.createdAt ?? ""))
      );
  }

  return {
    async deleteDocument(path) {
      documents.delete(path);
      notify(parentCollectionPath(path));
    },
    listenCollection(collectionPath, callback) {
      const callbacks = listeners.get(collectionPath) ?? new Set();
      callbacks.add(callback);
      listeners.set(collectionPath, callbacks);
      callback(listDocuments(collectionPath));

      return () => {
        callbacks.delete(callback);
      };
    },
    async listDocuments(collectionPath) {
      return listDocuments(collectionPath);
    },
    async readDocument(path) {
      return documents.has(path) ? clone(documents.get(path)) : null;
    },
    async setDocument(path, document, options = {}) {
      const currentDocument = documents.get(path);
      const nextDocument =
        options.merge && currentDocument
          ? { ...currentDocument, ...clone(document) }
          : clone(document);

      documents.set(path, nextDocument);
      notify(parentCollectionPath(path));
      return clone(nextDocument);
    }
  };
}

async function createHighlight(adapter, input) {
  const id = input.id ?? createDocumentId("highlight");
  const createdAt = input.createdAt ?? createIsoTimestamp();
  const highlight = {
    id,
    pageId: input.pageId,
    text: input.text,
    anchor: input.anchor,
    createdBy: input.createdBy,
    createdAt,
    color: input.color ?? "yellow"
  };

  await adapter.setDocument(highlightPath(highlight.pageId, id), highlight);
  return highlight;
}

async function createComment(adapter, input) {
  const id = input.id ?? createDocumentId("comment");
  const timestamp = input.createdAt ?? createIsoTimestamp();
  const comment = {
    id,
    highlightId: input.highlightId,
    pageId: input.pageId,
    body: input.body.trim(),
    authorId: input.authorId,
    createdAt: timestamp,
    updatedAt: input.updatedAt ?? timestamp
  };

  if (comment.body === "") {
    throw new TypeError("Comment body cannot be empty");
  }

  await adapter.setDocument(
    highlightCommentPath(comment.pageId, comment.highlightId, id),
    comment
  );
  return comment;
}

async function createOrReuseInvite(adapter, input) {
  const existingInvite = await adapter.readDocument(invitePath(input.inviteToken));

  if (existingInvite) {
    return existingInvite;
  }

  const invite = {
    inviteToken: input.inviteToken,
    pageId: input.pageId,
    createdBy: input.createdBy,
    createdAt: input.createdAt ?? createIsoTimestamp(),
    expiresAt: input.expiresAt ?? null
  };

  await adapter.setDocument(invitePath(invite.inviteToken), invite);
  return invite;
}

async function addCollaborator(adapter, pageId, collaborator) {
  const page = await adapter.readDocument(pagePath(pageId));

  if (!page) {
    throw new Error("Page not found");
  }

  const timestamp = collaborator.addedAt ?? createIsoTimestamp();
  const collaboratorRecord = {
    userId: collaborator.userId,
    role: collaborator.role ?? "collaborator",
    addedAt: timestamp
  };
  const collaborators = Array.from(
    new Set([...(page.collaborators ?? []), collaborator.userId])
  );
  const updatedPage = {
    ...page,
    collaborators,
    updatedAt: timestamp
  };

  await adapter.setDocument(
    pageCollaboratorPath(pageId, collaborator.userId),
    collaboratorRecord
  );
  await adapter.setDocument(pagePath(pageId), updatedPage);

  return updatedPage;
}

async function findOrCreatePage(adapter, input) {
  const { pageId, normalizedUrl } = getPageIdentity(input.url);
  const existingPage = await adapter.readDocument(pagePath(pageId));

  if (existingPage) {
    return existingPage;
  }

  const timestamp = input.createdAt ?? createIsoTimestamp();
  const page = {
    pageId,
    normalizedUrl,
    ownerId: input.ownerId,
    collaborators: [input.ownerId],
    inviteToken: null,
    createdAt: timestamp,
    updatedAt: timestamp
  };

  await adapter.setDocument(pagePath(pageId), page);
  await adapter.setDocument(pageCollaboratorPath(pageId, input.ownerId), {
    userId: input.ownerId,
    role: "owner",
    addedAt: timestamp
  });

  return page;
}

async function updatePage(adapter, pageId, updates) {
  const page = await adapter.readDocument(pagePath(pageId));

  if (!page) {
    throw new Error("Page not found");
  }

  const updatedPage = {
    ...page,
    ...updates,
    updatedAt: updates.updatedAt ?? createIsoTimestamp()
  };

  await adapter.setDocument(pagePath(pageId), updatedPage);
  return updatedPage;
}

async function updateComment(adapter, pageId, highlightId, commentId, updates) {
  const path = highlightCommentPath(pageId, highlightId, commentId);
  const comment = await adapter.readDocument(path);

  if (!comment) {
    throw new Error("Comment not found");
  }

  const body = updates.body?.trim();

  if (!body) {
    throw new TypeError("Comment body cannot be empty");
  }

  const updatedComment = {
    ...comment,
    body,
    updatedAt: updates.updatedAt ?? createIsoTimestamp()
  };

  await adapter.setDocument(path, updatedComment);
  return updatedComment;
}

async function deleteHighlight(adapter, pageId, highlightId) {
  const comments = await adapter.listDocuments(
    highlightCommentsPath(pageId, highlightId)
  );

  for (const comment of comments) {
    await adapter.deleteDocument(
      highlightCommentPath(pageId, highlightId, comment.id)
    );
  }

  await adapter.deleteDocument(highlightPath(pageId, highlightId));
}

async function deletePageData(adapter, pageId) {
  const [highlights, collaborators, invites] = await Promise.all([
    adapter.listDocuments(pageHighlightsPath(pageId)),
    adapter.listDocuments(pageCollaboratorsPath(pageId)),
    adapter.listDocuments("invites")
  ]);

  for (const highlight of highlights) {
    const comments = await adapter.listDocuments(
      highlightCommentsPath(pageId, highlight.id)
    );

    for (const comment of comments) {
      await adapter.deleteDocument(
        highlightCommentPath(pageId, highlight.id, comment.id)
      );
    }

    await adapter.deleteDocument(highlightPath(pageId, highlight.id));
  }

  for (const collaborator of collaborators) {
    await adapter.deleteDocument(pageCollaboratorPath(pageId, collaborator.userId));
  }

  for (const invite of invites.filter((item) => item.pageId === pageId)) {
    await adapter.deleteDocument(invitePath(invite.inviteToken));
  }

  await adapter.deleteDocument(pagePath(pageId));
}

function assertRepositoryAdapter(adapter) {
  for (const method of REQUIRED_ADAPTER_METHODS) {
    if (typeof adapter?.[method] !== "function") {
      throw new TypeError(`Firestore adapter must expose ${method}()`);
    }
  }
}

function createDocumentId(prefix) {
  const random =
    typeof crypto !== "undefined" && typeof crypto.getRandomValues === "function"
      ? crypto.getRandomValues(new Uint32Array(1))[0].toString(36)
      : Math.random().toString(36).slice(2);

  return `${prefix}_${Date.now().toString(36)}_${random}`;
}

function parentCollectionPath(documentPath) {
  return documentPath.split("/").slice(0, -1).join("/");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
