/**
 * Checks on the last API response. Your own When step stores it like this:
 *   PlantApi.create(ctx.token, plant).as("lastResponse");
 */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { HealthApi } from "../../api/HealthApi";
import { interpolate, nameOf } from "../../context";

/** Runs check(value) on one field of the last response. A missing field is undefined. */
function withField(path, check) {
  cy.get("@lastResponse").then((res) => {
    check(Cypress._.get(res.body, interpolate(path)));
  });
}

/** Numbers are compared as numbers (12.50 is 12.5). Write true, false and null as words. */
function expectSame(actual, expected, what) {
  if (typeof actual === "number") expect(actual, what).to.eq(Number(expected));
  else expect(actual === undefined ? actual : String(actual), what).to.eq(expected);
}

When("the health of the app is checked", () => {
  HealthApi.check().as("lastResponse");
});

Then("the response status should be {int}", (status) => {
  cy.get("@lastResponse").then((res) => {
    expect(res.status, `response status (the app answered: "${res.body.message}")`).to.eq(status);
  });
});

Then("the response message should be {string}", (message) => {
  withField("message", (value) => expect(value, "response message").to.eq(interpolate(message)));
});

// Several fields of "data" in one step. Names can be labels.
//   | name  | Fern  |
//   | price | 12.50 |
Then("the response data should be:", (table) => {
  Object.entries(table.rowsHash()).forEach(([field, expected]) => {
    withField(`data.${field}`, (value) => expectSame(value, nameOf(expected), field));
  });
});

// Any field, by its path: "errors.name", "data.content.0.price"
Then("the response field {string} should be {string}", (path, expected) => {
  withField(path, (value) => expectSame(value, nameOf(expected), path));
});

Then("the response field {string} should contain {string}", (path, expected) => {
  withField(path, (value) => expect(String(value), path).to.contain(nameOf(expected)));
});

Then("the response field {string} should be null", (path) => {
  withField(path, (value) => expect(value, path).to.eq(null));
});

Then("the response field {string} should exist", (path) => {
  withField(path, (value) => expect(value, path).to.not.eq(undefined));
});

Then("the response field {string} should not exist", (path) => {
  withField(path, (value) => expect(value, path).to.eq(undefined));
});

Then("the response list {string} should have {int} items", (path, count) => {
  withField(path, (value) => expect(value, path).to.have.length(count));
});

// For several requests at the same moment. Your When step stores them like this (see cy.apiRequestsAtOnce):
//   cy.apiRequestsAtOnce(...).as("responses");
// Then 1 request gets 200 and 3 requests get 404
Then("{int} request(s) get(s) {int} and {int} request(s) get(s) {int}", (count, status, otherCount, otherStatus) => {
  cy.get("@responses").then((responses) => {
    const expected = [...Array(count).fill(status), ...Array(otherCount).fill(otherStatus)];
    expect(responses.map((res) => res.status).sort().join(", "), "statuses").to.eq(expected.sort().join(", "));
  });
});
