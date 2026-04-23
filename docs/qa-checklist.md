# Extension Smoke Test Checklist

Use this checklist after `npm run build` and loading `dist` through `chrome://extensions`.

## Install and Basics

- Load the generated `dist` folder as an unpacked extension.
- Open a normal `http` or `https` article page.
- Click the extension action and confirm the sidebar opens directly.

## Highlighting

- Select non-empty article text.
- Confirm the floating toolbar appears near the selection.
- Activate the Highlight button with the mouse.
- Select another passage and create a second highlight.
- Reload the page and confirm highlights render again.
- Open the same URL in another tab and confirm existing highlights appear.

## Realtime and Sidebar

- Create a highlight in one tab.
- Confirm the second tab receives it without reload.
- Open the sidebar and confirm all page highlights are listed.
- Switch to another webpage and confirm the pinned sidebar updates to that page instead of showing the previous page details.
- Switch back to the first webpage and confirm its own highlights are restored.
- Open Pages and select a saved page from the dropdown.
- Confirm the page dropdown wraps long page titles cleanly.
- Confirm the current page highlights remain visible in the top section.
- Confirm the selected page panel appears below the highlights section.
- Click the selected page link card and confirm the saved page opens in a new tab.
- Close the selected page panel and confirm the sidebar returns to the active webpage highlights.
- Click Pages again and confirm the page dropdown closes.
- Click a sidebar highlight and confirm the page scrolls to that highlight.
- Click a rendered page highlight and confirm the matching sidebar item becomes active.
- Tab through sidebar highlight items and activate one with the keyboard.

## Pages

- Open Pages in the sidebar.
- Confirm the dropdown includes other saved pages with highlights and does not replace the current page list.
- Select a saved page and confirm its highlights appear.
- Close the selected page panel and confirm it disappears.
- Delete one highlight from the highlight list with the delete icon.
- Confirm the highlight disappears from the list and from the webpage, including after reload.

## Sharing

- Click the invite-link button in the sidebar and confirm the invite link is copied without showing the raw link.
- Open the invite link in another signed-in extension profile.
- Confirm the collaborator gains access to the page highlights.
- Confirm the sidebar no longer shows the no-collaborators empty state after acceptance.

## Comments

- Click the comment icon on a highlight list item.
- Add a comment using the inline save icon.
- Confirm the comment appears inside that highlight item.
- Edit the comment using the edit icon.
- Delete the comment using the delete icon.
- Open the same page in another tab and confirm the comment appears without reload.

## Unsupported Pages

- Try `chrome://settings`, Chrome Web Store, a PDF, and Google Docs.
- Confirm the extension surfaces a non-blocking unavailable state and does not crash.
