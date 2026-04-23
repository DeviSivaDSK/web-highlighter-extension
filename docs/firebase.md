# Firebase Configuration Contract

The extension expects Firebase configuration to be supplied by the local build or extension runtime. Do not commit real Firebase project secrets or environment-specific values.

## Required Keys

```js
{
  apiKey: "string",
  authDomain: "string",
  projectId: "string",
  storageBucket: "string",
  messagingSenderId: "string",
  appId: "string"
}
```

## Optional Keys

```js
{
  measurementId: "string"
}
```

## Runtime Shape

Until a bundler or environment injector is introduced, extension pages can expose local development config before importing shared Firebase modules:

```js
globalThis.WEB_HIGHLIGHTER_FIREBASE_CONFIG = {
  apiKey: "...",
  authDomain: "...",
  projectId: "...",
  storageBucket: "...",
  messagingSenderId: "...",
  appId: "..."
};
```

The shared Firebase client reads this shape, validates required keys, and initializes one Firebase app instance through an injected Firebase SDK provider.

## Client Boundary

Firebase SDK calls belong in `src/shared` modules. Content scripts should avoid direct Firebase imports and should communicate through extension messaging or shared repository abstractions.
