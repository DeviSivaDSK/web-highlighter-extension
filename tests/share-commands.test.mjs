import assert from "node:assert/strict";
import test from "node:test";

import {
  createFirestoreRepository,
  createInMemoryFirestoreAdapter
} from "../src/shared/firestore-repository.js";
import { buildInviteLink, readInviteTokenFromUrl } from "../src/shared/invite.js";
import { createShareCommands } from "../src/shared/share-commands.js";

test("builds and reads stable invite links", () => {
  const inviteLink = buildInviteLink(
    "https://example.com/article?b=2",
    "invite_123"
  );

  assert.equal(
    inviteLink,
    "https://example.com/article?b=2#web-highlighter-invite=invite_123"
  );
  assert.equal(readInviteTokenFromUrl(inviteLink), "invite_123");
});

test("shares a page and reuses the same invite token", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const commands = createShareCommands(repository, {
    getCurrentUser() {
      return { uid: "owner_1" };
    }
  });

  const firstShare = await commands.sharePage("https://example.com/a#intro");
  const secondShare = await commands.sharePage("https://example.com/a");

  assert.equal(firstShare.page.pageId, secondShare.page.pageId);
  assert.equal(firstShare.invite.inviteToken, secondShare.invite.inviteToken);
  assert.equal(
    readInviteTokenFromUrl(firstShare.inviteLink),
    firstShare.invite.inviteToken
  );
});

test("accepts an invite and adds the collaborator to the page", async () => {
  const repository = createFirestoreRepository(createInMemoryFirestoreAdapter());
  const ownerCommands = createShareCommands(repository, {
    getCurrentUser() {
      return { uid: "owner_1" };
    }
  });
  const collaboratorCommands = createShareCommands(repository, {
    getCurrentUser() {
      return { uid: "collaborator_1" };
    }
  });
  const share = await ownerCommands.sharePage("https://example.com/a");
  const accepted = await collaboratorCommands.acceptInvite(
    share.invite.inviteToken
  );

  assert.deepEqual(accepted.page.collaborators, [
    "owner_1",
    "collaborator_1"
  ]);
});
