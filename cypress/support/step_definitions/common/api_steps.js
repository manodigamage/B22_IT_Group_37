/**
 * Generic API steps. With these, most API test cases need NO new JavaScript:
 * write the scenario in the .feature file using the steps below.
 *
 * Full list with examples: see README.md -> "Step catalogue".
 */
import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { ctx, interpolate } from "../../context";

const RESPONSE = "lastResponse";

function parseBody(docString) {
  const text = interpolate(docString);
  try {
    return JSON.parse(text);
  } catch (e) {
    // Not valid JSON: send it as-is (useful for "malformed body" negative tests).
    return text;
  }
}

/**
 * Runs check(value) on a field of the last response body.
 * Note: the check runs INSIDE .then(), because a .then() that returns undefined keeps the
 * previous subject in Cypress, so `.then(() => value).should(...)` breaks for missing fields.
 */
function withResponseField(path, check) {
  return cy.get(`@${RESPONSE}`).then((res) => {
    check(Cypress._.get(res.body, interpolate(path)));
  });
}

// ---------------------------------------------------------------- who is calling

// role: "admin" | "client" | "guest" | "invalid token"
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

// For accounts created during the test, e.g. a newly registered Client.
Given("I am authenticated as client {string} with password {string}", (username, password) => {
  cy.apiLogin("client", interpolate(username), interpolate(password)).then((data) => {
    ctx.token = data.token;
  });
});

// ---------------------------------------------------------------- sending requests

When("I send a {string} request to {string}", (method, url) => {
  cy.then(() => cy.apiRequest(method, interpolate(url), { token: ctx.token }).as(RESPONSE));
});

When("I send a {string} request to {string} with body:", (method, url, docString) => {
  cy.then(() =>
    cy.apiRequest(method, interpolate(url), { token: ctx.token, body: parseBody(docString) }).as(RESPONSE)
  );
});

/**
 * Test data set-up: sends a request with a fresh ADMIN token without changing who
 * "I" am. The response can still be used by "I save the response field ...".
 */
Given("the admin has sent a {string} request to {string} with body:", (method, url, docString) => {
  cy.apiLogin("admin").then((data) => {
    cy.apiRequest(method, interpolate(url), { token: data.token, body: parseBody(docString) })
      .then((res) => {
        expect(res.status, `set-up request ${method} ${url} succeeded`).to.be.within(200, 299);
      })
      .as(RESPONSE);
  });
});

// ---------------------------------------------------------------- saving values

// e.g. And I save the response field "data.id" as "catId"   -> later use {catId}
Then("I save the response field {string} as {string}", (path, name) => {
  withResponseField(path, (value) => {
    ctx.vars[name] = value;
  });
});

// e.g. Given I save the text "Cat{rand:4}" as "catName"  -> later use {catName}
Given("I save the text {string} as {string}", (text, name) => {
  ctx.vars[name] = interpolate(text);
});

// ---------------------------------------------------------------- checking responses

Then("the response status should be {int}", (status) => {
  cy.get(`@${RESPONSE}`).its("status").should("eq", status);
});

Then("the response message should be {string}", (message) => {
  cy.get(`@${RESPONSE}`).its("body.message").should("eq", interpolate(message));
});

// Compares as text, so it works for numbers and booleans too: "data.id" should be "{catId}"
Then("the response field {string} should be {string}", (path, expected) => {
  withResponseField(path, (value) => {
    expect(String(value), `response field ${path}`).to.eq(interpolate(expected));
  });
});

Then("the response field {string} should be null", (path) => {
  withResponseField(path, (value) => {
    expect(value, `response field ${path}`).to.be.null;
  });
});

Then("the response field {string} should exist", (path) => {
  withResponseField(path, (value) => {
    expect(value, `response field ${path}`).to.not.be.undefined;
  });
});

Then("the response field {string} should not exist", (path) => {
  withResponseField(path, (value) => {
    expect(value, `response field ${path}`).to.be.undefined;
  });
});

Then("the response field {string} should contain {string}", (path, expected) => {
  withResponseField(path, (value) => {
    expect(String(value), `response field ${path}`).to.contain(interpolate(expected));
  });
});

Then("the response list {string} should have {int} items", (path, count) => {
  withResponseField(path, (value) => {
    expect(value, `response list ${path}`).to.have.length(count);
  });
});
