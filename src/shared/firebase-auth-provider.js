import { getFirebaseAuth } from "./firebase-client.js";

export function createFirebaseAuthProvider(sdk, auth = getFirebaseAuth()) {
  assertFirebaseAuthSdk(sdk);

  return {
    listenToAuthState(callback) {
      return sdk.onAuthStateChanged(auth, (user) => {
        callback(user ? createSignedInAuthState(user) : createSignedOutAuthState());
      });
    },
    async signInWithGoogle() {
      if (
        typeof sdk.GoogleAuthProvider !== "function" ||
        typeof sdk.signInWithPopup !== "function"
      ) {
        throw new Error("Firebase Auth SDK must expose GoogleAuthProvider and signInWithPopup");
      }

      const result = await sdk.signInWithPopup(
        auth,
        new sdk.GoogleAuthProvider()
      );

      return createUser(result.user);
    },
    async startEmailSignIn(email, actionCodeSettings) {
      if (typeof sdk.sendSignInLinkToEmail !== "function") {
        throw new Error("Firebase Auth SDK must expose sendSignInLinkToEmail");
      }

      await sdk.sendSignInLinkToEmail(auth, email, actionCodeSettings);
      return { email };
    },
    signOut() {
      return sdk.signOut(auth);
    }
  };
}

function createSignedInAuthState(user) {
  return {
    status: "signed-in",
    user: createUser(user)
  };
}

function createSignedOutAuthState() {
  return {
    status: "signed-out",
    user: null
  };
}

function createUser(user) {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    providerId: user.providerId ?? "firebase"
  };
}

function assertFirebaseAuthSdk(sdk) {
  for (const method of ["onAuthStateChanged", "signOut"]) {
    if (typeof sdk?.[method] !== "function") {
      throw new TypeError(`Firebase Auth SDK must expose ${method}()`);
    }
  }
}
