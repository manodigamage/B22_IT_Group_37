/** Who is using the app. The same steps work for API and UI features. */
import { Given, When, defineParameterType } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, nameOf } from "../../context";
import { LoginPage } from "../../pages/shared/LoginPage";
import { logInClient } from "../../test_data";

const INVALID_LOGIN = {
  token: "invalid.token.value",
  expiresAt: "2099-01-01T00:00:00Z",
  user: { username: "nobody", fullName: "Nobody" },
};

/** app: "admin" or "client". The two apps have separate logins, so one scenario can use both. */
function use(app, login) {
  ctx.token = login.token;
  ctx.uiSessions[app] = login;
}

const LOG_IN = {
  "the admin": () => cy.apiLogin("admin").then((login) => use("admin", login)),
  "a client": () => cy.apiLogin("client").then((login) => use("client", login)),
  nobody: () => {
    ctx.token = null;
    ctx.uiSessions = {};
  },
  "someone with an invalid token": () => {
    use("admin", INVALID_LOGIN);
    use("client", INVALID_LOGIN);
  },
};

defineParameterType({ name: "caller", regexp: /the admin|a client|nobody|someone with an invalid token/ });

// Given the admin is logged in
// In a Scenario Outline: Given <caller> is logged in
Given("{caller} is logged in", (caller) => {
  LOG_IN[caller]();
});

// A client from "these clients exist:"
Given("the client {string} is logged in", (label) => {
  logInClient(label).then((login) => use("client", login));
});

// On the "Admin Login" or "Login" page. Only for tests about logging in: "the admin is logged in" is much faster.
// Clients from "these clients exist:" have the password Passw0rd1.
When("the visitor logs in as {string} with the password {string}", (username, password) => {
  LoginPage.logIn(nameOf(username), password);
});
