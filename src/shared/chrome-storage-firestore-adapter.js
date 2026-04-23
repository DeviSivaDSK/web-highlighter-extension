const STORAGE_PREFIX = "webHighlighter.firestoreDocument:";

export function createChromeStorageFirestoreAdapter(storageArea) {
  if (!storageArea) {
    throw new TypeError("A chrome.storage area is required");
  }

  const listeners = new Map();

  if (globalThis.chrome?.storage?.onChanged) {
    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName !== "local") {
        return;
      }

      const changedPaths = Object.keys(changes)
        .filter((key) => key.startsWith(STORAGE_PREFIX))
        .map(fromStorageKey);

      for (const [collectionPath, callbacks] of listeners) {
        if (changedPaths.some((path) => parentCollectionPath(path) === collectionPath)) {
          notifyCollection(collectionPath, callbacks);
        }
      }
    });
  }

  async function notifyCollection(collectionPath, callbacks) {
    const documents = await listDocuments(collectionPath);

    for (const callback of callbacks) {
      callback(documents);
    }
  }

  async function listDocuments(collectionPath) {
    const allItems = await storageGet(null);
    const prefix = `${STORAGE_PREFIX}${collectionPath}/`;

    return Object.entries(allItems)
      .filter(([key]) => {
        const relativePath = key.slice(prefix.length);
        return key.startsWith(prefix) && !relativePath.includes("/");
      })
      .map(([, document]) => clone(document))
      .sort((left, right) =>
        String(left.createdAt ?? "").localeCompare(String(right.createdAt ?? ""))
      );
  }

  function storageGet(key) {
    return new Promise((resolve, reject) => {
      storageArea.get(key, (result) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        resolve(result ?? {});
      });
    });
  }

  function storageSet(items) {
    return new Promise((resolve, reject) => {
      storageArea.set(items, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        resolve();
      });
    });
  }

  function storageRemove(key) {
    return new Promise((resolve, reject) => {
      storageArea.remove(key, () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
          return;
        }

        resolve();
      });
    });
  }

  return {
    async deleteDocument(path) {
      await storageRemove(toStorageKey(path));
    },
    listenCollection(collectionPath, callback) {
      const callbacks = listeners.get(collectionPath) ?? new Set();
      callbacks.add(callback);
      listeners.set(collectionPath, callbacks);
      notifyCollection(collectionPath, callbacks);

      return () => {
        callbacks.delete(callback);

        if (callbacks.size === 0) {
          listeners.delete(collectionPath);
        }
      };
    },
    listDocuments,
    async readDocument(path) {
      const key = toStorageKey(path);
      const result = await storageGet(key);

      return result[key] ? clone(result[key]) : null;
    },
    async setDocument(path, document, options = {}) {
      const key = toStorageKey(path);
      const currentDocument = options.merge ? await this.readDocument(path) : null;
      const nextDocument =
        options.merge && currentDocument
          ? { ...currentDocument, ...clone(document) }
          : clone(document);

      await storageSet({ [key]: nextDocument });
      return clone(nextDocument);
    }
  };
}

function toStorageKey(path) {
  return `${STORAGE_PREFIX}${path}`;
}

function fromStorageKey(key) {
  return key.slice(STORAGE_PREFIX.length);
}

function parentCollectionPath(documentPath) {
  return documentPath.split("/").slice(0, -1).join("/");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}
