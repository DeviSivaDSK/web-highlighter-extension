# Collaborative Web Highlighter

Chrome Extension prototype for collaborative, realtime webpage highlighting.

## Current Status

Phase 0-15 foundation is in place:

- Manifest V3 extension scaffold
- Content script entry point
- Background service worker entry point
- Sidebar UI entry point
- Dependency-free build and quality scripts
- Architecture notes
- Firebase configuration contract and Firestore schema/rules
- Shared data types, URL identity, auth, and repository modules
- Content-script text selection and anchor capture
- Floating selection toolbar
- Local DOM highlight rendering with hover and active states
- Highlight save/load commands and background persistence coordinator
- Realtime highlight fan-out across tabs on the same page
- Invite-based page sharing
- One-click invite copying from the sidebar
- Sidebar highlight list, scroll navigation, active item state, highlight deletion, and inline comments
- Comment add, edit, and delete controls
- Sidebar automatically follows the active tab and keeps page details separate by normalized URL
- Header Pages dropdown for other saved highlighted pages, with a closeable selected-page panel while current-page highlights stay visible
- Branded extension icon and sidebar visual treatment
- Shared runtime message contracts and helpers
- Manual QA, Firebase production, privacy, and V1 release documentation
- URL, anchor, toolbar, rendering, invite, comment, command, and repository tests

## Requirements

- Node.js 20 or newer
- Google Chrome or a Chromium browser with extension developer mode

## Commands

Run commands with npm when available:

```powershell
npm run build
npm run check
npm test
npm run release:check
```

The underlying scripts are dependency-free and can also be run directly:

```powershell
node scripts/build.mjs
node scripts/check-format.mjs
node scripts/lint.mjs
node scripts/typecheck.mjs
node --test
node scripts/verify-release.mjs
```

## Load the Extension Locally

1. Build the extension:

   ```powershell
   node scripts/build.mjs
   ```

2. Open Chrome and go to `chrome://extensions`.
3. Enable `Developer mode`.
4. Click `Load unpacked`.
5. Select the generated `dist` folder from this repo.
6. Open a normal `http` or `https` webpage.
7. Click the extension action to open the sidebar directly.

## Project Structure

```text
public/
  manifest.json
scripts/
  build.mjs
  check-format.mjs
  lint.mjs
  typecheck.mjs
src/
  background/
  content/
  popup/
  shared/
  sidebar/
tests/
docs/
  architecture.md
  firebase.md
  firestore-schema.md
  firebase-production.md
  privacy-permissions.md
  qa-checklist.md
  v1-release-checklist.md
```

## Notes

Runtime persistence currently uses a Firestore-shaped repository backed by `chrome.storage.local`, so highlights survive reloads during local development. The shared Firebase adapter boundaries are in place for swapping the repository to Firestore once project credentials and SDK bundling are configured.

Manual Chrome QA still needs to be recorded in `docs/manual-qa-results.md` before a real release. Production Firebase Auth/Firestore wiring also remains a deployment task; the repository adapter boundaries are ready for that swap.
