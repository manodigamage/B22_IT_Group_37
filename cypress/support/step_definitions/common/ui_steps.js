/**
 * Generic UI steps. Elements are found by their data-testid attribute
 * (right-click an element -> Inspect to see it, e.g. data-testid="category-name").
 *
 * Full list with examples: see README.md -> "Step catalogue".
 */
import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, interpolate } from "../../context";

// ---------------------------------------------------------------- logins

// Logs in through the API and puts the login in the browser (fast, no typing).
// Use the login form steps below only when the login page itself is being tested.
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

// ---------------------------------------------------------------- navigation

When("I open the page {string}", (path) => {
  cy.then(() => cy.visitWithSessions(interpolate(path), ctx.uiSessions));
});

Then("I should be on the page {string}", (path) => {
  cy.location("pathname").should("eq", interpolate(path));
});

Then("the browser tab title should be {string}", (title) => {
  cy.title().should("eq", interpolate(title));
});

// ---------------------------------------------------------------- actions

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

// ---------------------------------------------------------------- checks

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

Then("the text {string} should be visible", (text) => {
  cy.contains(interpolate(text)).should("be.visible");
});

Then("the text {string} should not be visible", (text) => {
  cy.contains(interpolate(text)).should("not.exist");
});
