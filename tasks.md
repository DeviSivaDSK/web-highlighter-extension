# Collaborative Web Highlighter Tasks

Source PRD: [WebHighlighter_PRD.md](WebHighlighter_PRD.md)

## Task Format

Each task is intentionally atomic and includes its dependencies.

- `ID`: Stable task identifier.
- `Depends on`: Prior tasks that must be completed first.
- `Deliverable`: The concrete output of the task.
- `Acceptance`: The minimum condition that proves the task is done.

---

## Phase 0: Project Foundation

### T-001: Choose Extension Architecture

- Depends on: None
- Deliverable: Document the chosen Chrome Extension architecture.
- Acceptance: Architecture notes define Manifest V3 usage, content script, background service worker, popup, sidebar UI, Firebase client boundary, and local build approach.

### T-002: Initialize Project Structure

- Depends on: T-001
- Deliverable: Base source folders for extension, shared utilities, styles, tests, and documentation.
- Acceptance: Repo contains clear folders for `src/content`, `src/background`, `src/popup`, `src/sidebar`, `src/shared`, `public`, and `tests`.

### T-003: Add Build Tooling

- Depends on: T-002
- Deliverable: JavaScript or TypeScript build pipeline for Chrome extension assets.
- Acceptance: A single command builds extension-ready files into a distributable folder.

### T-004: Add Code Quality Tooling

- Depends on: T-003
- Deliverable: Formatting, linting, and basic type checking commands.
- Acceptance: Commands exist for format check, lint check, and type check, and they pass on the starter project.

### T-005: Create Manifest V3 File

- Depends on: T-003
- Deliverable: `manifest.json` for the Chrome extension.
- Acceptance: Manifest declares extension name, version, permissions, host permissions, content scripts, background service worker, action popup, and sidebar entry point.

### T-006: Add Development Load Instructions

- Depends on: T-005
- Deliverable: README instructions for local extension loading.
- Acceptance: A developer can build the extension and load the generated folder in Chrome using the README.

---

## Phase 1: Firebase and Data Foundation

### T-007: Create Firebase Project Configuration Contract

- Depends on: T-002
- Deliverable: Documented Firebase environment variables and config shape.
- Acceptance: Required Firebase config keys are listed without committing real secrets.

### T-008: Add Firebase Client Initialization

- Depends on: T-007
- Deliverable: Shared Firebase initialization module.
- Acceptance: Extension code can import a single Firebase app instance without duplicate initialization.

### T-009: Define Highlight Type

- Depends on: T-002
- Deliverable: Shared highlight data type matching the PRD model.
- Acceptance: Type includes `id`, `pageId`, `text`, `anchor`, `createdBy`, `createdAt`, and `color`.

### T-010: Define Anchor Type

- Depends on: T-009
- Deliverable: Shared anchor type for selected text location.
- Acceptance: Type includes `startOffset`, `endOffset`, `quote`, `contextBefore`, and `contextAfter`.

### T-011: Define Page Collaboration Type

- Depends on: T-009
- Deliverable: Shared data type for a shared page or collaboration room.
- Acceptance: Type includes page identifier, normalized URL, owner, collaborators, invite token, created timestamp, and updated timestamp.

### T-012: Design Firestore Collection Paths

- Depends on: T-009, T-011
- Deliverable: Firestore schema notes.
- Acceptance: Schema defines where users, pages, collaborators, invites, and highlights are stored.

### T-013: Draft Firestore Security Rules

- Depends on: T-012
- Deliverable: Initial Firebase security rules.
- Acceptance: Rules restrict highlight reads and writes to authenticated users with access to the page.

### T-014: Add Firestore Repository Layer

- Depends on: T-008, T-012
- Deliverable: Shared functions for highlight and page data access.
- Acceptance: Code exposes create, read, listen, and delete operations without UI-specific logic.

---

## Phase 2: Authentication

### T-015: Add Auth State Listener

- Depends on: T-008
- Deliverable: Shared auth state module.
- Acceptance: Extension can detect signed-in, signed-out, and loading states.

### T-016: Implement Google Sign-In

- Depends on: T-015
- Deliverable: Google authentication flow.
- Acceptance: User can sign in with Google from extension UI and auth state updates.

### T-017: Implement Email Sign-In Entry Point

- Depends on: T-015
- Deliverable: Email login UI and handler.
- Acceptance: User can start an email login flow from extension UI.

### T-018: Add Sign-Out Action

- Depends on: T-015
- Deliverable: Sign-out control.
- Acceptance: Signed-in user can sign out and UI returns to signed-out state.

### T-019: Add Not Logged In Empty State

- Depends on: T-015
- Deliverable: Signed-out UI state.
- Acceptance: Extension shows "Sign in to sync your highlights" when authentication is required.

---

## Phase 3: Page Identity and URL Normalization

### T-020: Implement URL Normalizer

- Depends on: T-009
- Deliverable: Utility that converts current tab URL into a stable `pageId`.
- Acceptance: Utility removes irrelevant fragments, handles trailing slashes consistently, and returns the same ID for equivalent page URLs.

### T-021: Add URL Normalizer Tests

- Depends on: T-020
- Deliverable: Unit tests for URL normalization.
- Acceptance: Tests cover query strings, fragments, trailing slashes, protocol, and host casing.

### T-022: Create Page Lookup Function

- Depends on: T-014, T-020
- Deliverable: Repository function to find or create a page record.
- Acceptance: Authenticated user can initialize page collaboration state for the current URL.

---

## Phase 4: Text Selection and Anchor Capture

### T-023: Inject Content Script

- Depends on: T-005
- Deliverable: Content script loaded on supported webpages.
- Acceptance: Content script runs on normal webpages and does not run on unsupported Chrome pages.

### T-024: Detect Text Selection

- Depends on: T-023
- Deliverable: Selection listener in the content script.
- Acceptance: Selecting non-empty page text emits selected text and selection rectangle data.

### T-025: Ignore Invalid Selections

- Depends on: T-024
- Deliverable: Selection filtering logic.
- Acceptance: Empty selections, whitespace-only selections, and selections inside extension UI are ignored.

### T-026: Capture Selection Anchor Offsets

- Depends on: T-024, T-010
- Deliverable: Anchor builder for selected text.
- Acceptance: Anchor includes start offset, end offset, and exact quote for selected text.

### T-027: Capture Anchor Context

- Depends on: T-026
- Deliverable: Context extraction around selected text.
- Acceptance: Anchor includes nearby `contextBefore` and `contextAfter` text.

### T-028: Add Anchor Capture Tests

- Depends on: T-027
- Deliverable: Unit tests or DOM tests for anchor capture.
- Acceptance: Tests cover single-node text, multi-node text, repeated selected text, and nested inline elements.

---

## Phase 5: Floating Highlight Toolbar

### T-029: Create Floating Toolbar Container

- Depends on: T-024
- Deliverable: Lightweight toolbar rendered near selected text.
- Acceptance: Toolbar appears near a valid selection and hides when selection is cleared.

### T-030: Add Highlight Button

- Depends on: T-029
- Deliverable: Highlight action button.
- Acceptance: Toolbar includes a visible "Highlight" control.

### T-031: Position Toolbar Reliably

- Depends on: T-029
- Deliverable: Toolbar positioning logic.
- Acceptance: Toolbar remains within viewport on top, bottom, left, and right edge selections.

### T-032: Style Toolbar as Minimal Overlay

- Depends on: T-030
- Deliverable: Toolbar CSS.
- Acceptance: Toolbar is readable, compact, and does not permanently clutter the page.

---

## Phase 6: Local Highlight Rendering

### T-033: Implement DOM Text Wrapping

- Depends on: T-027
- Deliverable: Function that wraps anchored text in highlight markup.
- Acceptance: Selected text is wrapped without changing visible surrounding text.

### T-034: Apply Highlight Instantly

- Depends on: T-030, T-033
- Deliverable: Client-side optimistic highlight application.
- Acceptance: Clicking "Highlight" immediately applies yellow highlight styling to selected text.

### T-035: Support Multiple Highlights Per Page

- Depends on: T-034
- Deliverable: Rendering logic for multiple highlights.
- Acceptance: User can create more than one highlight on the same page without removing prior highlights.

### T-036: Add Highlight Hover State

- Depends on: T-034
- Deliverable: Highlight hover styling.
- Acceptance: Highlight has a visible hover state.

### T-037: Make Highlights Clickable

- Depends on: T-034
- Deliverable: Click handler for rendered highlights.
- Acceptance: Clicking a highlight emits or stores the selected highlight ID for UI use.

### T-038: Add Highlight Rendering Tests

- Depends on: T-035, T-036, T-037
- Deliverable: DOM tests for rendering behavior.
- Acceptance: Tests verify wrapping, multiple highlights, hover class availability, and click ID mapping.

---

## Phase 7: Highlight Persistence

### T-039: Create Highlight Save Command

- Depends on: T-014, T-022, T-034
- Deliverable: Function that saves a new highlight to Firestore.
- Acceptance: Highlight document is created with page ID, selected text, anchor, creator, timestamp, and color.

### T-040: Handle Save Failure

- Depends on: T-039
- Deliverable: Save error handling.
- Acceptance: User receives a non-blocking failure state if highlight sync fails.

### T-041: Load Existing Page Highlights

- Depends on: T-014, T-022, T-033
- Deliverable: Initial page highlight loader.
- Acceptance: Existing highlights for the current page render after page load.

### T-042: Persist Highlights Across Reloads

- Depends on: T-039, T-041
- Deliverable: End-to-end persistence behavior.
- Acceptance: A created highlight appears again after reloading the page.

---

## Phase 8: Real-Time Collaboration

### T-043: Add Firestore Highlight Listener

- Depends on: T-014, T-041
- Deliverable: Realtime listener for current page highlights.
- Acceptance: New remote highlights are received without page reload.

### T-044: Render Remote Highlights

- Depends on: T-043, T-033
- Deliverable: Remote highlight rendering path.
- Acceptance: Highlight created from another authenticated session appears on the current page.

### T-045: Deduplicate Optimistic and Remote Highlights

- Depends on: T-039, T-043
- Deliverable: Highlight reconciliation logic.
- Acceptance: A locally-created highlight does not render twice when Firestore emits it back.

### T-046: Sync Across Tabs

- Depends on: T-043, T-045
- Deliverable: Multi-tab sync behavior.
- Acceptance: A highlight created in one tab appears in another tab on the same page.

### T-047: Add Listener Cleanup

- Depends on: T-043
- Deliverable: Cleanup for page unload and navigation changes.
- Acceptance: Listeners unsubscribe when the content script is torn down or page context changes.

---

## Phase 9: Page Sharing

### T-048: Create Share Page Command

- Depends on: T-022
- Deliverable: Function that creates or reuses an invite token for the current page.
- Acceptance: Authenticated user can generate a shareable invite token for the page.

### T-049: Build Invite Link Format

- Depends on: T-048
- Deliverable: Stable invite URL format.
- Acceptance: Invite link contains enough information to identify the shared page invite.

### T-050: Add Share Page UI

- Depends on: T-048, T-049
- Deliverable: Share control in popup or sidebar.
- Acceptance: User can click "Share Page" and see a generated link.

### T-051: Add Copy Invite Link Action

- Depends on: T-050
- Deliverable: Clipboard copy action.
- Acceptance: User can copy the invite link and receives success feedback.

### T-052: Implement Invite Acceptance

- Depends on: T-049, T-013
- Deliverable: Flow that grants collaborator access from a valid invite.
- Acceptance: Authenticated collaborator opening an invite gains access to the page highlights.

### T-053: Add No Collaborators Empty State

- Depends on: T-050
- Deliverable: Collaboration empty state.
- Acceptance: UI shows "Share this page to collaborate" when the page has no collaborators.

---

## Phase 10: Sidebar Panel

### T-054: Create Sidebar Shell

- Depends on: T-005
- Deliverable: Sidebar UI entry point.
- Acceptance: Sidebar opens from extension icon or configured shortcut path.

### T-055: Connect Sidebar to Current Tab

- Depends on: T-020, T-054
- Deliverable: Messaging between sidebar and active tab.
- Acceptance: Sidebar can determine the active tab page ID.

### T-056: Display Current Page Highlights List

- Depends on: T-041, T-055
- Deliverable: Sidebar highlight list.
- Acceptance: Sidebar lists all highlights for the current page.

### T-057: Add Empty Highlights State

- Depends on: T-056
- Deliverable: Empty state for pages without highlights.
- Acceptance: Sidebar shows "Highlight something to get started" when no highlights exist.

### T-058: Add Scroll-To-Highlight Action

- Depends on: T-037, T-056
- Deliverable: Sidebar item click behavior.
- Acceptance: Clicking a sidebar highlight scrolls the page to the rendered highlight.

### T-059: Highlight Active Sidebar Item

- Depends on: T-037, T-058
- Deliverable: Active item state in sidebar.
- Acceptance: Clicking a rendered page highlight selects the corresponding sidebar item.

---

## Phase 11: Extension Messaging and State

### T-060: Define Message Types

- Depends on: T-009, T-011
- Deliverable: Shared message contracts for content, sidebar, popup, and background.
- Acceptance: Message types cover auth state, current page, highlight created, highlight selected, scroll request, and share request.

### T-061: Add Runtime Message Helpers

- Depends on: T-060
- Deliverable: Typed or structured wrapper around Chrome runtime messaging.
- Acceptance: UI modules can send and receive messages without duplicating raw message names.

### T-062: Route Current Tab Events

- Depends on: T-061
- Deliverable: Background or shared coordinator for active tab state.
- Acceptance: Sidebar and popup receive correct current tab context.

---

## Phase 12: UX Polish and Accessibility

### T-063: Add Consistent Visual Theme

- Depends on: T-032, T-054
- Deliverable: Shared CSS tokens for extension UI and highlights.
- Acceptance: Toolbar, sidebar, popup, and highlight styles feel visually consistent.

### T-064: Add Keyboard Accessibility for Toolbar

- Depends on: T-030
- Deliverable: Keyboard support for toolbar actions.
- Acceptance: User can activate highlight action with keyboard focus.

### T-065: Add Keyboard Accessibility for Sidebar

- Depends on: T-056, T-058
- Deliverable: Keyboard support for sidebar list navigation.
- Acceptance: User can tab through highlights and activate scroll-to-highlight with keyboard.

### T-066: Add Loading States

- Depends on: T-015, T-041, T-056
- Deliverable: Loading UI for auth, highlight list, and share actions.
- Acceptance: UI does not appear broken while auth or Firestore data is loading.

### T-067: Add Non-Blocking Error States

- Depends on: T-040, T-050, T-056
- Deliverable: Error UI for auth, save, load, and share failures.
- Acceptance: Errors are visible without blocking reading or page interaction.

---

## Phase 13: Validation and QA

### T-068: Add Unit Test Coverage

- Depends on: T-021, T-028, T-038
- Deliverable: Core unit test suite.
- Acceptance: URL normalization, anchor capture, and highlight rendering tests pass.

### T-069: Add Extension Smoke Test Checklist

- Depends on: T-042, T-046, T-052, T-058
- Deliverable: Manual QA checklist.
- Acceptance: Checklist covers install, sign in, highlight creation, reload persistence, multi-tab sync, invite sharing, and sidebar navigation.

### T-070: Test On Static Article Page

- Depends on: T-069
- Deliverable: Verified result on a simple article page.
- Acceptance: Highlight creation, persistence, and sidebar navigation work on a static webpage.

### T-071: Test On Dynamic Content Page

- Depends on: T-070
- Deliverable: Verified result on a page with dynamic DOM updates.
- Acceptance: Existing highlights remain usable after common dynamic content changes.

### T-072: Test Unsupported Pages

- Depends on: T-023, T-069
- Deliverable: Unsupported-page behavior validation.
- Acceptance: Extension handles Chrome Web Store, browser settings, PDFs, and Google Docs without crashing.

---

## Phase 14: Release Readiness

### T-073: Add Production Firebase Setup Notes

- Depends on: T-013, T-048
- Deliverable: Deployment notes for Firebase Auth, Firestore, and security rules.
- Acceptance: Notes explain required Firebase console settings and rule deployment steps.

### T-074: Add Privacy and Permissions Notes

- Depends on: T-005, T-073
- Deliverable: Documentation for requested Chrome permissions and data usage.
- Acceptance: Each extension permission has a clear product justification.

### T-075: Prepare Chrome Extension Package

- Depends on: T-006, T-068, T-069, T-074
- Deliverable: Release-ready extension build.
- Acceptance: Build output can be loaded into Chrome and contains no development-only secrets.

### T-076: Create V1 Release Checklist

- Depends on: T-075
- Deliverable: Final launch checklist.
- Acceptance: Checklist covers build, auth, Firestore rules, manual QA, permissions, privacy notes, and known limitations.

---

## Phase 15: Later Phase - Comments

### T-077: Define Comment Data Type

- Depends on: T-009
- Deliverable: Shared comment model.
- Acceptance: Type includes comment ID, highlight ID, page ID, body, author, created timestamp, and updated timestamp.

### T-078: Add Comment Firestore Paths

- Depends on: T-077
- Deliverable: Firestore schema extension for comments.
- Acceptance: Comments can be scoped to a highlight and secured by page access.

### T-079: Add Comment List to Sidebar

- Depends on: T-056, T-078
- Deliverable: Sidebar comment display for selected highlight.
- Acceptance: Selecting a highlight shows its comments.

### T-080: Add Comment Creation

- Depends on: T-079
- Deliverable: Comment input and save behavior.
- Acceptance: Authenticated collaborator can add a comment to a highlight.

### T-081: Add Realtime Comment Sync

- Depends on: T-080
- Deliverable: Realtime listener for highlight comments.
- Acceptance: Comments added by another collaborator appear without reload.

---

## Phase Dependency Summary

1. Phase 0 creates the extension project foundation.
2. Phase 1 creates Firebase, schema, and data access foundations.
3. Phase 2 enables authenticated users.
4. Phase 3 gives every webpage a stable collaboration identity.
5. Phase 4 captures selected text and anchors.
6. Phase 5 exposes the highlight action.
7. Phase 6 renders highlights locally.
8. Phase 7 persists highlights.
9. Phase 8 syncs highlights in real time.
10. Phase 9 enables invite-based collaboration.
11. Phase 10 adds sidebar browsing and navigation.
12. Phase 11 hardens cross-extension messaging.
13. Phase 12 polishes UX and accessibility.
14. Phase 13 validates core behavior.
15. Phase 14 prepares V1 for release.
16. Phase 15 adds later-phase comments.
