/**
 * The login pages of both apps, "Admin Login" and "Login" (SRS 5 and 6.1). They have the same form.
 * This is the pattern for your own page objects, in cypress/support/pages/.
 *
 * Four rules for a page object:
 *   1. Locators stay in this file. Steps never see them.
 *   2. Its functions are things a user does (log in), not clicks and key presses.
 *   3. It checks nothing. It gives back what the page shows, and the step decides if that is right.
 *   4. The waiting happens here: a function ends when the page is ready for the next step.
 */
import { AppPage } from "./AppPage";

export const LoginPage = {
  logIn(username, password) {
    AppPage.fillIn("login-username", username);
    AppPage.fillIn("login-password", password);
    cy.byTestId("login-submit").click();
    cy.pageIsReady();
  },
};
