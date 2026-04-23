# Privacy and Permissions Notes

## Data Use

The extension stores selected highlight text, anchor context, comments, page URLs, collaborator IDs, and timestamps so collaborators can view annotations on the same page.

## Chrome Permissions

- `activeTab`: used to connect sidebar actions to the current tab.
- `tabs`: used by the background service worker to identify the current tab for sidebar navigation and sharing.
- `identity`: used by the local Google sign-in entry point and future Firebase Auth integration.
- `sidePanel`: used to open and render the highlights sidebar.
- `storage`: used for local development persistence and auth state storage.

## Host Permissions

- `http://*/*` and `https://*/*`: required so the content script can detect selected text and render highlights on supported webpages.

## Non-Goals

The V1 extension does not support PDFs, browser-internal pages, Chrome Web Store pages, or Google Docs as first-class targets.
