export function createCommentCommands(repository, options = {}) {
  const getCurrentUser = options.getCurrentUser ?? createLocalUser;

  return {
    async addComment(input) {
      const user = await getCurrentUser();

      return repository.createComment({
        id: input.id,
        pageId: input.pageId,
        highlightId: input.highlightId,
        body: input.body,
        authorId: user.uid,
        createdAt: input.createdAt
      });
    },
    deleteComment(pageId, highlightId, commentId) {
      return repository.deleteComment(pageId, highlightId, commentId);
    },
    listComments(pageId, highlightId) {
      return repository.listComments(pageId, highlightId);
    },
    listenToComments(pageId, highlightId, callback) {
      return repository.listenToComments(pageId, highlightId, callback);
    },
    updateComment(input) {
      return repository.updateComment(
        input.pageId,
        input.highlightId,
        input.commentId,
        {
          body: input.body
        }
      );
    }
  };
}

function createLocalUser() {
  return {
    uid: "local-user"
  };
}
