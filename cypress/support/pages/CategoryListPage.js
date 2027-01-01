/** The Categories page (SRS 6.3.1). What it shares with the other lists is in shared/ListPage.js. */
import { AppPage } from "./shared/AppPage";
import { ListPage } from "./shared/ListPage";

export const CategoryListPage = {
  open: () => AppPage.open("Categories"),

  goToAddCategory() {
    cy.byTestId("add-category").click();
    cy.pageIsReady();
  },

  /** Opens the list with a search for this name, and yields the list. */
  find(name) {
    AppPage.open("Categories", { search: name });
    return ListPage.list();
  },
};
