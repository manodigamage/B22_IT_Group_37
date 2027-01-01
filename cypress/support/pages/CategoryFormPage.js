/** The Add Category and Edit Category pages (SRS 6.3.2). They have the same form. */
import { AppPage } from "./shared/AppPage";

export const CategoryFormPage = {
  /** Changes only the fields that are given. parent: a main category, or "None (main category)". */
  fillIn({ name, parent }) {
    if (name !== undefined) AppPage.fillIn("category-name", name);
    if (parent !== undefined) cy.byTestId("category-parent").select(parent);
  },

  save(fields) {
    CategoryFormPage.fillIn(fields);
    cy.byTestId("category-save").click();
    cy.pageIsReady();
  },
};
