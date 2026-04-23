# V1 Release Checklist

- Run `npm test`.
- Run `npm run check`.
- Run `npm run build`.
- Run `npm run release:check`.
- Load `dist` in Chrome and complete `docs/qa-checklist.md`.
- Configure Firebase Auth providers.
- Deploy Firestore rules.
- Confirm production Firebase config is injected outside source control.
- Review `docs/privacy-permissions.md`.
- Confirm no development-only secrets or test fixtures are included in release notes.
- Record known limitations: unsupported PDFs, browser-internal pages, Chrome Web Store pages, and Google Docs.
