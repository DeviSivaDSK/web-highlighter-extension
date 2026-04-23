export function createHighlightCommands(repository, options = {}) {
  const getCurrentUser = options.getCurrentUser ?? createLocalUser;

  return {
    async loadPageHighlights(pageUrl) {
      const user = await getCurrentUser();
      const page = await repository.findOrCreatePage({
        url: pageUrl,
        ownerId: user.uid
      });
      const highlights = await repository.listHighlights(page.pageId);

      return { page, highlights };
    },
    async saveHighlight(input) {
      const user = await getCurrentUser();
      const page = await repository.findOrCreatePage({
        url: input.pageUrl,
        ownerId: user.uid
      });
      const highlight = await repository.createHighlight({
        id: input.id,
        pageId: page.pageId,
        text: input.text,
        anchor: input.anchor,
        createdBy: user.uid,
        createdAt: input.createdAt,
        color: input.color ?? "yellow"
      });

      return { page, highlight };
    },
    listenToPageHighlights(pageId, callback) {
      return repository.listenToHighlights(pageId, callback);
    }
  };
}

function createLocalUser() {
  return {
    uid: "local-user"
  };
}
