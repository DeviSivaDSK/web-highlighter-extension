# Firestore Schema

## Collections

```text
users/{userId}
pages/{pageId}
pages/{pageId}/collaborators/{userId}
pages/{pageId}/highlights/{highlightId}
pages/{pageId}/highlights/{highlightId}/comments/{commentId}
invites/{inviteToken}
```

## Users

Stores basic profile state for authenticated users.

```js
{
  displayName: "Ada Lovelace",
  email: "ada@example.com",
  photoURL: "https://...",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

## Pages

Stores one collaboration room per normalized webpage URL.

```js
{
  pageId: "page_...",
  normalizedUrl: "https://example.com/article?a=1",
  ownerId: "user_id",
  inviteToken: "token_or_null",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```

## Collaborators

Grants page access to authenticated users.

```js
{
  userId: "user_id",
  role: "owner" | "collaborator",
  addedAt: Timestamp
}
```

## Invites

Maps share tokens to pages.

```js
{
  inviteToken: "token",
  pageId: "page_...",
  createdBy: "user_id",
  createdAt: Timestamp,
  expiresAt: Timestamp | null
}
```

## Highlights

Stored below the page they belong to.

```js
{
  id: "highlight_id",
  pageId: "page_...",
  text: "selected text",
  anchor: {
    startOffset: 123,
    endOffset: 150,
    quote: "selected text",
    contextBefore: "words before",
    contextAfter: "words after"
  },
  createdBy: "user_id",
  createdAt: Timestamp,
  color: "yellow"
}
```

## Comments

Stored below the highlight they belong to.

```js
{
  id: "comment_id",
  highlightId: "highlight_id",
  pageId: "page_...",
  body: "Comment body",
  authorId: "user_id",
  createdAt: Timestamp,
  updatedAt: Timestamp
}
```
