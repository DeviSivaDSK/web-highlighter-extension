import { getFirestore } from "./firebase-client.js";

export function createFirebaseFirestoreAdapter(sdk, db = getFirestore()) {
  assertFirebaseFirestoreSdk(sdk);

  return {
    deleteDocument(path) {
      return sdk.deleteDoc(createDocumentReference(sdk, db, path));
    },
    listenCollection(collectionPath, callback) {
      return sdk.onSnapshot(createCollectionReference(sdk, db, collectionPath), (snapshot) => {
        callback(snapshot.docs.map(createDocumentFromSnapshot));
      });
    },
    async listDocuments(collectionPath) {
      const snapshot = await sdk.getDocs(
        createCollectionReference(sdk, db, collectionPath)
      );

      return snapshot.docs.map(createDocumentFromSnapshot);
    },
    async readDocument(path) {
      const snapshot = await sdk.getDoc(createDocumentReference(sdk, db, path));
      return snapshot.exists() ? createDocumentFromSnapshot(snapshot) : null;
    },
    setDocument(path, document, options = {}) {
      return sdk.setDoc(
        createDocumentReference(sdk, db, path),
        document,
        options
      );
    }
  };
}

function createCollectionReference(sdk, db, path) {
  return sdk.collection(db, ...splitPath(path));
}

function createDocumentReference(sdk, db, path) {
  return sdk.doc(db, ...splitPath(path));
}

function createDocumentFromSnapshot(snapshot) {
  return {
    id: snapshot.id,
    ...snapshot.data()
  };
}

function splitPath(path) {
  return path.split("/").filter(Boolean);
}

function assertFirebaseFirestoreSdk(sdk) {
  for (const method of [
    "collection",
    "deleteDoc",
    "doc",
    "getDoc",
    "getDocs",
    "onSnapshot",
    "setDoc"
  ]) {
    if (typeof sdk?.[method] !== "function") {
      throw new TypeError(`Firebase Firestore SDK must expose ${method}()`);
    }
  }
}
