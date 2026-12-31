/** The question the app asks before it deletes or deactivates something. */

function answer(button) {
  // While the dialog is fading in it ignores clicks. It takes the focus at the moment it is ready.
  cy.byTestId("confirm-dialog").should("have.focus");
  cy.byTestId(button).click();
  // The app acts on the answer once the dark background has gone.
  cy.get(".modal-backdrop").should("not.exist");
  cy.pageIsReady();
}

export const ConfirmDialog = {
  question: () => cy.byTestId("confirm-message"),
  confirm: () => answer("confirm-ok"),
  cancel: () => answer("confirm-cancel"),
};
