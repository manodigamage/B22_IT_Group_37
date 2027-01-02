import { AppPage } from "../shared/AppPage";
import { ConfirmDialog } from "../shared/ConfirmDialog";
import { ListPage } from "../shared/ListPage";

export const UsersPage = {
  open() {
    AppPage.open("Users");
  },

  search(query) {
    cy.byTestId("user-search").clear().type(query, { parseSpecialCharSequences: false });
    cy.byTestId("user-search-button").click();
    cy.pageIsReady();
  },

  filterByStatus(status) {
    cy.byTestId("user-status-filter").select(status);
    cy.pageIsReady();
  },

  cancelDeactivation(username) {
    ListPage.choose("Deactivate", username);
    ConfirmDialog.cancel();
  },

  deactivate(username) {
    ListPage.choose("Deactivate", username);
    ConfirmDialog.confirm();
  },

  activate(username) {
    ListPage.choose("Activate", username);
  },

  deactivateAndVisitCatalog(username) {
    ListPage.choose("Deactivate", username);
    ConfirmDialog.confirm();
    AppPage.open("Plant Catalog");
  },

  list: () => cy.get("#users-body"),

  row(username) {
    return cy
      .get("#users-body tr")
      .filter((_, row) => row.innerText.includes(username));
  },
};
