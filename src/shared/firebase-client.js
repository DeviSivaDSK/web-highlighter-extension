import {
  assertFirebaseConfig,
  readFirebaseConfig
} from "./firebase-config.js";

let firebaseProvider = null;
let appInstance = null;

export function configureFirebaseProvider(provider) {
  if (!provider || typeof provider.initializeApp !== "function") {
    throw new TypeError("Firebase provider must expose initializeApp(config)");
  }

  firebaseProvider = provider;
  appInstance = null;
}

export function getConfiguredFirebaseProvider() {
  return firebaseProvider;
}

export function getFirebaseApp(config = readFirebaseConfig()) {
  if (appInstance) {
    return appInstance;
  }

  if (!firebaseProvider) {
    throw new Error("Firebase provider has not been configured");
  }

  const existingApps =
    typeof firebaseProvider.getApps === "function"
      ? firebaseProvider.getApps()
      : [];

  if (existingApps.length > 0) {
    appInstance =
      typeof firebaseProvider.getApp === "function"
        ? firebaseProvider.getApp()
        : existingApps[0];
    return appInstance;
  }

  appInstance = firebaseProvider.initializeApp(assertFirebaseConfig(config));
  return appInstance;
}

export function getFirebaseAuth() {
  if (!firebaseProvider || typeof firebaseProvider.getAuth !== "function") {
    throw new Error("Firebase provider must expose getAuth(app)");
  }

  return firebaseProvider.getAuth(getFirebaseApp());
}

export function getFirestore() {
  if (!firebaseProvider || typeof firebaseProvider.getFirestore !== "function") {
    throw new Error("Firebase provider must expose getFirestore(app)");
  }

  return firebaseProvider.getFirestore(getFirebaseApp());
}

export function resetFirebaseClientForTests() {
  firebaseProvider = null;
  appInstance = null;
}
