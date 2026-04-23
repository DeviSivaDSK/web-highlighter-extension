# Manual QA Results

Manual browser QA should be recorded here before a V1 release.

## Current Automated Verification

- `npm test` covers URL identity, anchor capture, toolbar positioning, rendering helpers, highlight commands, invite commands, comment commands, highlight deletion cleanup, and repository behavior.
- `npm run check` covers formatting, lint rules, and JavaScript syntax.
- `npm run build` produces the loadable `dist` folder.
- `npm run release:check` verifies required distribution files and scans for obvious committed Firebase secrets.

## Static Article Page

- Fixture: `tests/fixtures/static-article.html`
- Status: ready for manual browser verification.
- Required result: highlight creation, deletion, reload persistence, and sidebar navigation work.

## Dynamic Content Page

- Fixture: `tests/fixtures/dynamic-content.html`
- Status: ready for manual browser verification.
- Required result: existing highlights remain usable after common dynamic content changes.

## Unsupported Pages

- Targets: Chrome Web Store, browser settings, PDFs, and Google Docs.
- Status: ready for manual browser verification.
- Required result: unsupported pages show an unavailable state and do not crash the extension.
