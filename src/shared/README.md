# Shared Modules

Shared extension modules live here.

Current modules:

- `anchor.js`: text anchor capture helpers.
- `auth.js`: auth state listener and sign-in/sign-out commands.
- `firebase-client.js`: singleton Firebase app boundary.
- `firebase-config.js`: Firebase configuration validation.
- `firebase-auth-provider.js`: Firebase Auth adapter for shared auth commands.
- `firebase-firestore-adapter.js`: Firestore SDK adapter for repository commands.
- `firestore-paths.js`: Firestore document and collection paths.
- `firestore-repository.js`: UI-agnostic page and highlight data access.
- `highlight-commands.js`: highlight save, load, and listen commands.
- `highlight-renderer.js`: DOM highlight rendering and click helpers.
- `highlight-toolbar.js`: floating toolbar creation and positioning.
- `invite.js`: invite token and invite link helpers.
- `messages.js`: runtime message and port contracts.
- `runtime-messaging.js`: promise wrappers for runtime and tab messages.
- `saved-pages-commands.js`: saved highlighted page listing and deletion commands.
- `share-commands.js`: share link creation and invite acceptance.
- `comment-commands.js`: comment creation, editing, deletion, listing, and realtime listeners.
- `chrome-storage-firestore-adapter.js`: local Firestore-shaped storage adapter.
- `theme.css`: shared UI theme tokens for extension pages.
- `types.js`: JSDoc data contracts.
- `url.js`: URL normalization and page identity helpers.
