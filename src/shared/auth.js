export const AUTH_STORAGE_KEY = "webHighlighter.authState";

let authProvider = null;
let memoryAuthState = createSignedOutState();
const memoryListeners = new Set();

export function configureAuthProvider(provider) {
  authProvider = provider;
}

export function createLoadingAuthState() {
  return {
    status: "loading",
    user: null
  };
}

export function createSignedOutState() {
  return {
    status: "signed-out",
    user: null
  };
}

export function createSignedInState(user) {
  return {
    status: "signed-in",
    user
  };
}

export function listenToAuthState(callback) {
  callback(createLoadingAuthState());

  if (authProvider?.listenToAuthState) {
    return authProvider.listenToAuthState(callback);
  }

  let active = true;
  const storage = getChromeStorage();

  readStoredAuthState().then((state) => {
    if (active) {
      callback(state);
    }
  });

  memoryListeners.add(callback);

  const storageListener = (changes, areaName) => {
    if (areaName !== "local" || !changes[AUTH_STORAGE_KEY]) {
      return;
    }

    callback(changes[AUTH_STORAGE_KEY].newValue ?? createSignedOutState());
  };

  if (storage && chrome.storage.onChanged) {
    chrome.storage.onChanged.addListener(storageListener);
  }

  return () => {
    active = false;
    memoryListeners.delete(callback);

    if (storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.removeListener(storageListener);
    }
  };
}

export async function signInWithGoogle() {
  if (authProvider?.signInWithGoogle) {
    return authProvider.signInWithGoogle();
  }

  const profile = await readChromeIdentityProfile();
  const email = profile.email || "google-user@local.web-highlighter";
  const user = {
    uid: `google:${email}`,
    email,
    displayName: profile.email || "Google user",
    photoURL: null,
    providerId: "google.com"
  };

  await writeAuthState(createSignedInState(user));
  return user;
}

export async function startEmailSignIn(email) {
  if (authProvider?.startEmailSignIn) {
    return authProvider.startEmailSignIn(email);
  }

  const normalizedEmail = normalizeEmail(email);
  const user = {
    uid: `email:${normalizedEmail}`,
    email: normalizedEmail,
    displayName: normalizedEmail,
    photoURL: null,
    providerId: "password"
  };

  await writeAuthState(createSignedInState(user));
  return user;
}

export async function signOut() {
  if (authProvider?.signOut) {
    return authProvider.signOut();
  }

  await writeAuthState(createSignedOutState());
  return createSignedOutState();
}

async function readStoredAuthState() {
  const storage = getChromeStorage();

  if (!storage) {
    return memoryAuthState;
  }

  const result = await storage.get(AUTH_STORAGE_KEY);
  return result[AUTH_STORAGE_KEY] ?? createSignedOutState();
}

async function writeAuthState(state) {
  const storage = getChromeStorage();

  if (storage) {
    await storage.set({ [AUTH_STORAGE_KEY]: state });
  } else {
    memoryAuthState = state;

    for (const listener of memoryListeners) {
      listener(state);
    }
  }
}

function getChromeStorage() {
  return globalThis.chrome?.storage?.local ?? null;
}

async function readChromeIdentityProfile() {
  if (!globalThis.chrome?.identity?.getProfileUserInfo) {
    return {};
  }

  return new Promise((resolve) => {
    chrome.identity.getProfileUserInfo((profile) => {
      if (chrome.runtime.lastError) {
        resolve({});
        return;
      }

      resolve(profile ?? {});
    });
  });
}

function normalizeEmail(email) {
  if (typeof email !== "string" || !email.includes("@")) {
    throw new TypeError("Enter a valid email address");
  }

  return email.trim().toLowerCase();
}
