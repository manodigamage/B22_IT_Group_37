/** The Dashboard of the Admin App (SRS 6.2). */
export const DashboardPage = {
  /** link: the text of a link at the bottom of a card, e.g. "View users". */
  followLink(link) {
    cy.contains('[data-testid^="dashboard-link-"]', link).click();
    cy.pageIsReady();
  },
};
