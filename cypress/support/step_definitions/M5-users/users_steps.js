import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
import { UserApi } from "../../api/UserApi";
import { ctx, interpolate, nameOf, newName } from "../../context";

Given("the public API has registered a new Client", () => {
  const label = "API Client";
  const username = newName("client", label);
  const password = "Test@12345";

  AccountApi.register({
    fullName: "Module Five Tester",
    username,
    email: `${username}@example.com`,
    password,
    confirmPassword: password,
  }).then((response) => {
    expect(response.status, `public API registration (the app answered: ${JSON.stringify(response.body)})`).to.eq(201);
    ctx.vars.registeredUsername = username;
    ctx.vars.registeredPassword = password;
  });
});

Given("the upper-case username for Client {string} is saved as {string}", (label, key) => {
  ctx.vars[key] = nameOf(label).toUpperCase();
});

Given("the upper-case email for Client {string} is saved as {string}", (label, key) => {
  ctx.vars[key] = `${nameOf(label)}@example.com`.toUpperCase();
});

When("the Client signs in with the registered credentials", () => {
  AccountApi.logInToClientApp({
    username: ctx.vars.registeredUsername,
    password: ctx.vars.registeredPassword,
  }).as("lastResponse");
});

When("the admin searches users for {string}", (label) => {
  UserApi.list(ctx.token, { search: nameOf(label), status: "ALL", page: 1, size: 10 }).as("lastResponse");
});

When("the admin searches users for the upper-case partial of Client {string}", (label) => {
  const partial = nameOf(label).slice(-4).toUpperCase();
  UserApi.list(ctx.token, { search: partial, status: "ALL", page: 1, size: 10 }).as("lastResponse");
});

When("the user list is requested", () => {
  UserApi.list(ctx.token, { page: 1, size: 10 }).as("lastResponse");
});

When("a Client registration is submitted with:", (table) => {
  const body = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([field, value]) => [field, interpolate(value)])
  );
  AccountApi.register(body).as("lastResponse");
});

Then("the response shows Client {string} as the only result", (label) => {
  cy.get("@lastResponse").then((response) => {
    const { content, totalElements } = response.body.data;
    expect(totalElements, "matching user count").to.eq(1);
    expect(content, "matching user list").to.have.length(1);
    expect(content[0].username, "matching Client username").to.eq(nameOf(label));
    expect(content[0].role, "matching user role").to.eq("CLIENT");
  });
});
