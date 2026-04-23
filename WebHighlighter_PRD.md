# PRD: Collaborative Web Highlighter (Chrome Extension)

## TL;DR

Build a browser extension that allows users to highlight text on any webpage and share those highlights with collaborators in real time.

Users can:
- Highlight text on any webpage
- See highlights from collaborators instantly
- Share pages with others via invite link
- Add comments to highlights (later phase)
- Stay synced across sessions and browsers

The product combines:
- A Chrome extension frontend (content scripts + UI)
- Firebase backend (Auth + Firestore + Realtime listeners)

The experience should feel:
- Fast
- Seamless
- Native to browsing
- Collaborative without friction

---

# 1. Problem Statement

Users frequently read and research online but lack a simple way to:
- capture insights directly on webpages
- collaborate with others in context
- revisit important parts of content

Existing tools either:
- store highlights in isolation (no collaboration), or
- require copying content into separate apps (breaking flow)

We need a lightweight, in-context, collaborative annotation layer on top of the web.

---

# 2. Goals

## Business Goals
- Build a highly engaging, habit-forming extension
- Drive daily usage via passive integration into browsing
- Create foundation for future collaboration SaaS (teams, research, education)
- Enable viral growth via shared pages

## User Goals
- Highlight text directly on webpages
- See highlights persist across sessions
- Collaborate with others in real time
- Share annotated pages easily
- Stay focused without leaving the page

## Non-Goals
- Not a full document editor
- Not a note-taking app replacement
- Not supporting PDFs or Google Docs in V1
- No offline collaboration in V1
- No enterprise permission systems in V1

---

# 3. Users

## Primary Users
- Researchers
- Students
- Product managers
- Founders
- Analysts
- Content teams

## Use Cases
- Annotating articles with teammates
- Reviewing documentation collaboratively
- Sharing insights with context
- Highlighting key learnings while reading

---

# 4. Product Principles

1. **Zero friction**
   - Highlighting should feel native (like selecting text)

2. **Context is everything**
   - Highlights must stay anchored correctly

3. **Real-time by default**
   - Changes should feel instant

4. **Lightweight collaboration**
   - No heavy setup or onboarding

5. **Invisible until needed**
   - UI should not clutter the page

---

# 5. Core Features

## 5.1 Text Highlighting
- Select text → highlight appears
- Highlight persists after reload
- Multiple highlights per page

## 5.2 Real-Time Collaboration
- Multiple users see highlights instantly
- Sync across tabs and devices

## 5.3 Page Sharing
- Invite collaborators via link
- Shared access to highlights

## 5.4 Sidebar Panel
- View all highlights on page
- Navigate to highlight
- (Later) View comments

## 5.5 Authentication
- Google / Email login required

---

# 6. User Experience

## 6.1 Highlight Creation Flow

1. User selects text
2. Small floating toolbar appears
3. User clicks “Highlight”
4. Highlight is applied instantly
5. Highlight syncs to backend
6. Other users see it in real time

---

## 6.2 Highlight Rendering

Highlights:
- Use semi-transparent background color
- Are clickable
- Show hover state
- Optionally show author (later phase)

---

## 6.3 Sidebar

Triggered by extension icon or shortcut.

Contains:
- List of highlights
- Scroll-to-highlight on click
- Author (later)
- Comments (later)

---

## 6.4 Collaboration Flow

1. User clicks “Share Page”
2. Link is generated
3. User sends link to collaborator
4. Collaborator opens page + installs extension
5. Highlights appear instantly

---

## 6.5 Empty States

- No highlights: “Highlight something to get started”
- Not logged in: “Sign in to sync your highlights”
- No collaborators: “Share this page to collaborate”

---

# 7. Functional Requirements

## 7.1 Highlight Data Model

```json
{
  "id": "highlight_id",
  "pageId": "normalized_url",
  "text": "selected text",
  "anchor": {
    "startOffset": 123,
    "endOffset": 150,
    "quote": "exact selected text",
    "contextBefore": "previous words",
    "contextAfter": "next words"
  },
  "createdBy": "user_id",
  "createdAt": "timestamp",
  "color": "yellow"
}
