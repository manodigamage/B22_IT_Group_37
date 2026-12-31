/**
 * OLD STEPS - do not use them in new scenarios. `npm run check` rejects them.
 *
 * They describe clicks, addresses, JSON and test ids, which belongs in page objects and API clients. They are only
 * here so that scenarios written before that change still run. Delete this file once nothing uses it any more.
 */
import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, interpolate } from "../../context";

const RESPONSE = "lastResponse";

function parseBody(docString) {
  const text = interpolate(docString);
  try {
    return JSON.parse(text);
  } catch (e) {
    return text; // not valid JSON: sent as it is
  }
}

// ---------------------------------------------------------------- API

Given("I am authenticated as {string}", (role) => {
  if (role === "guest") {
    ctx.token = null;
  } else if (role === "invalid token") {
    ctx.token = "invalid.token.value";
  } else {
    cy.apiLogin(role).then((data) => {
      ctx.token = data.token;
    });
  }
});

Given("I am authenticated as client {string} with password {string}", (username, password) => {
  cy.apiLogin("client", interpolate(username), interpolate(password)).then((data) => {
    ctx.token = data.token;
  });
});

When("I send a {string} request to {string}", (method, url) => {
  cy.then(() => cy.apiRequest(method, interpolate(url), { token: ctx.token }).as(RESPONSE));
});

When("I send a {string} request to {string} with body:", (method, url, docString) => {
  cy.then(() =>
    cy.apiRequest(method, interpolate(url), { token: ctx.token, body: parseBody(docString) }).as(RESPONSE)
  );
});

Given("the admin has sent a {string} request to {string} with body:", (method, url, docString) => {
  cy.apiLogin("admin").then((data) => {
    cy.apiRequest(method, interpolate(url), { token: data.token, body: parseBody(docString) })
      .then((res) => {
        expect(res.status, `set-up request ${method} ${url} succeeded`).to.be.within(200, 299);
      })
      .as(RESPONSE);
  });
});

Then("I save the response field {string} as {string}", (path, name) => {
  cy.get(`@${RESPONSE}`).then((res) => {
    ctx.vars[name] = Cypress._.get(res.body, interpolate(path));
  });
});

Given("I save the text {string} as {string}", (text, name) => {
  ctx.vars[name] = interpolate(text);
});

// ---------------------------------------------------------------- UI

Given("I am logged in to the Admin App", () => {
  cy.apiLogin("admin").then((data) => {
    ctx.uiSessions.admin = data;
  });
});

Given("I am logged in to the Client App", () => {
  cy.apiLogin("client").then((data) => {
    ctx.uiSessions.client = data;
  });
});

Given("I am logged in to the Client App as {string} with password {string}", (username, password) => {
  cy.apiLogin("client", interpolate(username), interpolate(password)).then((data) => {
    ctx.uiSessions.client = data;
  });
});

Given("I am a guest", () => {
  ctx.uiSessions = {};
});

When("I open the page {string}", (path) => {
  cy.then(() => cy.visitWithSessions(interpolate(path), ctx.uiSessions));
});

Then("I should be on the page {string}", (path) => {
  cy.location("pathname").should("eq", interpolate(path));
});

When("I type {string} into {string}", (text, testId) => {
  const value = interpolate(text);
  cy.byTestId(testId).clear();
  if (value !== "") cy.byTestId(testId).type(value);
});

When("I clear {string}", (testId) => {
  cy.byTestId(testId).clear();
});

When("I click {string}", (testId) => {
  cy.byTestId(testId).click();
});

When("I click the text {string}", (text) => {
  cy.contains(interpolate(text)).click();
});

When("I select {string} from {string}", (option, testId) => {
  cy.byTestId(testId).select(interpolate(option));
});

When("I log in through the form with username {string} and password {string}", (username, password) => {
  const user = interpolate(username);
  const pass = interpolate(password);
  if (user !== "") cy.byTestId("login-username").clear().type(user);
  if (pass !== "") cy.byTestId("login-password").clear().type(pass, { log: false });
  cy.byTestId("login-submit").click();
});

Then("{string} should contain {string}", (testId, text) => {
  cy.byTestId(testId).should("contain.text", interpolate(text));
});

Then("{string} should have the text {string}", (testId, text) => {
  cy.byTestId(testId).invoke("text").then((t) => {
    expect(t.trim()).to.eq(interpolate(text));
  });
});

Then("{string} should be visible", (testId) => {
  cy.byTestId(testId).should("be.visible");
});

Then("{string} should not exist", (testId) => {
  cy.byTestId(testId).should("not.exist");
});

Then("{string} should be disabled", (testId) => {
  cy.byTestId(testId).should("be.disabled");
});

Then("{string} should be enabled", (testId) => {
  cy.byTestId(testId).should("be.enabled");
});

Then("{string} should have the value {string}", (testId, value) => {
  cy.byTestId(testId).should("have.value", interpolate(value));
});
