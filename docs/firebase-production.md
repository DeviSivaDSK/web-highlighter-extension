# Production Firebase Setup

## Firebase Console

1. Create a Firebase project.
2. Enable Google Auth and email link or email/password Auth.
3. Create a Firestore database in production mode.
4. Add the Chrome extension origin and any invite-hosting origin to authorized Auth domains.
5. Register a web app and copy its Firebase config into the deployment environment, not source control.

## Firestore Rules

Deploy the rules in `firestore.rules` after reviewing collaborator and invite behavior for your production access model.

```powershell
firebase deploy --only firestore:rules
```

## Extension Configuration

The shared Firebase boundary expects the shape documented in `docs/firebase.md`. The current local runtime uses `chrome.storage.local`; production should configure the Firebase SDK provider and swap the repository adapter to Firestore.

## Invite Flow

Invite links use the normalized page URL with a `web-highlighter-invite` hash token. Firestore stores the token in `invites/{inviteToken}` and maps it to `pages/{pageId}`.
