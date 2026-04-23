export function createSavedPagesCommands(repository) {
  return {
    async listSavedPages() {
      const pages = await repository.listPages();
      const pagesWithCounts = await Promise.all(
        pages.map(async (page) => {
          const highlights = await repository.listHighlights(page.pageId);

          return {
            ...page,
            highlightCount: highlights.length
          };
        })
      );

      return pagesWithCounts
        .filter((page) => page.highlightCount > 0)
        .sort((left, right) =>
          String(right.updatedAt ?? "").localeCompare(String(left.updatedAt ?? ""))
        );
    },
    deleteSavedPage(pageId) {
      return repository.deletePageData(pageId);
    }
  };
}
