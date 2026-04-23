# Extension Architecture

## Goal

Build a Chrome Extension that lets authenticated users highlight text on webpages, persist those highlights, and collaborate in realtime through Firebase.

## Manifest Version

The extension uses Chrome Manifest V3.

Core MV3 components:

- `public/manifest.json`: Extension manifest copied into `dist`.
- `src/background/service-worker.js`: Background service worker for extension-level events and future tab/sidebar coordination.
- `src/content/content.js`: Content script injected into supported webpages.
- `src/content/content.css`: Styles injected with the content script.
- `src/sidebar/*`: Side panel UI for page highlights and collaboration controls.

## Content Script Boundary

The content script owns webpage interaction:

- Detecting selected text.
- Rendering the floating highlight toolbar.
- Capturing text anchors.
- Rendering highlight spans on the page.
- Relaying page events to extension UI through Chrome runtime messaging.
- Applying optimistic local highlights immediately after the user clicks the highlight action.

It should avoid Firebase imports. Webpage DOM work and backend work stay separate so page injection remains small and easier to reason about.

## Background Service Worker Boundary

The background service worker owns extension coordination:

- Install and startup events.
- Active-tab routing.
- Extension-action sidebar opening behavior.
- Cross-context message routing.
- Highlight save/load commands.
- Page highlight subscriptions and listener cleanup.
- Realtime fan-out to content scripts on the same normalized page.
- Invite creation and acceptance.
- Sidebar current-tab context, scroll routing, and active highlight state.
- Comment creation and realtime comment subscriptions.

The service worker should stay thin. Business logic belongs in shared modules or UI-specific modules.

## Sidebar Boundary

The sidebar is the persistent reading companion:

- List highlights for the active page.
- Scroll to selected highlight.
- Show empty states.
- Show comments for the selected highlight.
- Show collaboration and share-link state.
- Open a wrapped Pages dropdown from the header.
- Show and close the selected-page detail panel below highlights.

The sidebar communicates with the active content script through typed runtime messages.

## Firebase Boundary

Firebase access will live in `src/shared` modules in later phases:

- Firebase initialization.
- Auth state.
- Firestore repositories.
- Realtime listeners.

Content scripts request data through extension messaging rather than importing Firebase directly. This avoids mixing page DOM mutation with backend state management and reduces content-script bundle size.

For local development, Phase 7-8 persistence uses the same repository contract backed by `chrome.storage.local`. The Firestore adapter remains the production boundary once Firebase credentials and SDK bundling are configured.

## Runtime Messaging

Shared message names live in `src/shared/messages.js`. Runtime helper functions live in `src/shared/runtime-messaging.js`.

The background service worker is the coordinator for active tab context, share requests, invite acceptance, highlight creation and selection, scroll requests, comment creation, and realtime update fan-out.

## Local Build Approach

Phase 0 uses dependency-free Node scripts:

- `scripts/build.mjs` cleans and recreates `dist`.
- Static assets from `public` are copied to `dist`.
- Extension source folders from `src` are copied into matching `dist` folders.
- `scripts/check-format.mjs`, `scripts/lint.mjs`, and `scripts/typecheck.mjs` provide baseline checks without package installation.

This keeps the extension loadable immediately. Later phases can replace or extend the build with TypeScript, Vite, esbuild, or Firebase bundling when external dependencies are introduced.
