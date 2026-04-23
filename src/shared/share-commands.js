import { createInviteToken, buildInviteLink } from "./invite.js";

export function createShareCommands(repository, options = {}) {
  const getCurrentUser = options.getCurrentUser ?? createLocalUser;

  return {
    async sharePage(pageUrl) {
      const user = await getCurrentUser();
      const page = await repository.findOrCreatePage({
        url: pageUrl,
        ownerId: user.uid
      });
      const inviteToken = page.inviteToken ?? createInviteToken(page.pageId);
      const invite = await repository.createOrReuseInvite({
        inviteToken,
        pageId: page.pageId,
        createdBy: user.uid
      });
      const nextPage =
        page.inviteToken === invite.inviteToken
          ? page
          : await repository.updatePage(page.pageId, {
              inviteToken: invite.inviteToken
            });

      return {
        page: nextPage,
        invite,
        inviteLink: buildInviteLink(nextPage.normalizedUrl, invite.inviteToken)
      };
    },
    async acceptInvite(inviteToken) {
      const user = await getCurrentUser();
      const invite = await repository.getInvite(inviteToken);

      if (!invite) {
        throw new Error("Invite link is no longer valid");
      }

      const page = await repository.addCollaborator(invite.pageId, {
        userId: user.uid,
        role: "collaborator"
      });

      return { invite, page };
    }
  };
}

function createLocalUser() {
  return {
    uid: "local-user"
  };
}
