import {
  listenToAuthState,
  signInWithGoogle,
  signOut,
  startEmailSignIn
} from "../shared/auth.js";
import { MESSAGE_TYPES } from "../shared/messages.js";
import { sendRuntimeMessage } from "../shared/runtime-messaging.js";

const authStatus = document.querySelector("#auth-status");
const copyInviteLinkButton = document.querySelector("#copy-invite-link");
const emailForm = document.querySelector("#email-sign-in-form");
const emailInput = document.querySelector("#email-input");
const feedback = document.querySelector("#popup-feedback");
const googleSignInButton = document.querySelector("#google-sign-in");
const inviteLinkInput = document.querySelector("#invite-link");
const openSidebarButton = document.querySelector("#open-sidebar");
const sharePageButton = document.querySelector("#share-page");
const sharePanel = document.querySelector("#share-panel");
const signedInPanel = document.querySelector("#signed-in-panel");
const signedOutPanel = document.querySelector("#signed-out-panel");
const signOutButton = document.querySelector("#sign-out");
const userSummary = document.querySelector("#user-summary");

listenToAuthState(renderAuthState);

googleSignInButton?.addEventListener("click", async () => {
  await runAuthAction("Signing in...", () => signInWithGoogle());
});

emailForm?.addEventListener("submit", async (event) => {
  event.preventDefault();
  await runAuthAction("Starting email sign-in...", () =>
    startEmailSignIn(emailInput.value)
  );
});

signOutButton?.addEventListener("click", async () => {
  await runAuthAction("Signing out...", () => signOut());
});

sharePageButton?.addEventListener("click", async () => {
  await runAuthAction("Creating invite link...", async () => {
    const context = await sendRuntimeMessage({
      type: MESSAGE_TYPES.getActiveTabContext,
      source: "popup"
    });

    if (!context?.ok) {
      throw new Error(context?.error ?? "Active tab is unavailable");
    }

    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.sharePage,
      source: "popup",
      pageUrl: context.tab.url
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Invite link could not be created");
    }

    inviteLinkInput.value = result.inviteLink;
    sharePanel.hidden = false;
    feedback.textContent = "Invite link ready.";
  });
});

copyInviteLinkButton?.addEventListener("click", async () => {
  await runAuthAction("Copying invite link...", async () => {
    if (!inviteLinkInput.value) {
      throw new Error("Create an invite link first");
    }

    await navigator.clipboard.writeText(inviteLinkInput.value);
    feedback.textContent = "Invite link copied.";
  });
});

openSidebarButton?.addEventListener("click", async () => {
  await runAuthAction("Opening sidebar...", async () => {
    const context = await sendRuntimeMessage({
      type: MESSAGE_TYPES.getActiveTabContext,
      source: "popup"
    });

    if (!context?.ok) {
      throw new Error(context?.error ?? "Active tab is unavailable");
    }

    const result = await sendRuntimeMessage({
      type: MESSAGE_TYPES.openSidebar,
      source: "popup",
      windowId: context.tab.windowId
    });

    if (!result?.ok) {
      throw new Error(result?.error ?? "Sidebar could not be opened");
    }

    feedback.textContent = "";
  });
});

function renderAuthState(state) {
  feedback.textContent = "";

  if (state.status === "loading") {
    authStatus.textContent = "Checking sign-in status...";
    signedOutPanel.hidden = true;
    signedInPanel.hidden = true;
    sharePanel.hidden = true;
    return;
  }

  if (state.status === "signed-in") {
    authStatus.textContent = "Highlights will sync for this account.";
    userSummary.textContent = state.user.email || state.user.displayName;
    signedOutPanel.hidden = true;
    signedInPanel.hidden = false;
    return;
  }

  authStatus.textContent = "Sign in to sync your highlights";
  signedOutPanel.hidden = false;
  signedInPanel.hidden = true;
  sharePanel.hidden = true;
}

async function runAuthAction(pendingMessage, action) {
  feedback.textContent = pendingMessage;

  try {
    await action();
    if (feedback.textContent === pendingMessage) {
      feedback.textContent = "";
    }
  } catch (error) {
    feedback.textContent = error.message;
  }
}
