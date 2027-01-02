import { Given, When, Then } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
import { UserApi } from "../../api/UserApi";
import { ctx, idOf, interpolate, nameOf, newName } from "../../context";
import { RegistrationPage } from "../../pages/M5-users/RegistrationPage";
import { UsersPage } from "../../pages/M5-users/UsersPage";
import { asAdmin } from "../../test_data";

const TEST_PASSWORD = "Test@12345";

function valuesFrom(table) {
  return Object.fromEntries(Object.entries(table.rowsHash()).map(([key, value]) => [key, interpolate(value)]));
}

Given("the public API has registered a new Client", () => {
  const label = "api registered Client";
  const username = newName("client", label);
  const email = `${username}@example.com`;

  return AccountApi.register({
    fullName: "Module Five Tester",
    username,
    email,
    password: TEST_PASSWORD,
    confirmPassword: TEST_PASSWORD,
  }).then((response) => {
    expect(response.status, `public API registration (the app answered: ${JSON.stringify(response.body)})`).to.eq(201);
    ctx.vars.registeredUsername = username;
    ctx.vars.registeredPassword = TEST_PASSWORD;
  });
});

Given("a Client with an active session exists", () => {
  const label = "session Client";
  const username = newName("client", label);
  const password = Cypress.expose("newClientPassword");

  return AccountApi.registerLikeThePage({
    fullName: "Session Test Client",
    username,
    email: `${username}@example.com`,
    password,
    confirmPassword: password,
  }).then((response) => {
    expect(response.status, `Client setup registration (the app answered: ${JSON.stringify(response.body)})`).to.eq(201);
    return AccountApi.logInToClientApp({ username, password });
  }).then((login) => {
    ctx.vars.clientToken = login.body.data.token;
    ctx.vars.clientId = idOf(label);
  });
});

Given("the Admin deactivates that Client", () => {
  return asAdmin((token) =>
    UserApi.deactivate(token, ctx.vars.clientId).then((response) => {
      expect(response.status, "Client setup deactivation").to.eq(200);
    })
  );
});

When("the Client signs in with the registered credentials", () => {
  AccountApi.logInToClientApp({
    username: ctx.vars.registeredUsername,
    password: ctx.vars.registeredPassword,
  }).as("lastResponse");
});

When("a Client registration is submitted with:", (table) => {
  AccountApi.register(valuesFrom(table)).as("lastResponse");
});

When("the admin searches users for {string}", (label) => {
  UserApi.list(ctx.token, { search: nameOf(label), status: "ALL", page: 1, size: 10 }).as("lastResponse");
});

When("the admin searches users for an upper-case partial of {string}", (label) => {
  const search = nameOf(label).slice(-5).toUpperCase();
  UserApi.list(ctx.token, { search, status: "ALL", page: 1, size: 10 }).as("lastResponse");
});

When("the user list is requested", () => {
  UserApi.list(ctx.token, { page: 1, size: 10 }).as("lastResponse");
});

When("the admin deactivates Client {string}", (label) => {
  UserApi.deactivate(ctx.token, idOf(label)).as("lastResponse");
});

When("the admin activates Client {string}", (label) => {
  UserApi.activate(ctx.token, idOf(label)).as("lastResponse");
});

When("the Client checks their profile with the saved access token", () => {
  AccountApi.whoAmI(ctx.vars.clientToken).as("lastResponse");
});

When("the Client registration form is opened", () => {
  RegistrationPage.open();
});

When("the visitor submits a Client registration with:", (table) => {
  RegistrationPage.submit(valuesFrom(table));
});

When("the Admin Users page is opened", () => {
  UsersPage.open();
});

When("the Admin searches users for {string}", (query) => {
  UsersPage.search(nameOf(query));
});

When("the Admin filters users by {string}", (status) => {
  UsersPage.filterByStatus(interpolate(status));
});

When("the Admin cancels deactivation of Client {string}", (username) => {
  UsersPage.cancelDeactivation(nameOf(username));
});

When("the Admin deactivates Client {string}", (username) => {
  UsersPage.deactivate(nameOf(username));
});

When("the Admin activates Client {string}", (username) => {
  UsersPage.activate(nameOf(username));
});

When("the Admin deactivates Client {string} and the Client revisits the Plant Catalog", (username) => {
  UsersPage.deactivateAndVisitCatalog(nameOf(username));
});

Then("the registration form shows every required field", () => {
  RegistrationPage.requiredFields.forEach((field) => RegistrationPage.field(field).should("be.visible"));
});

Then("the registration form shows the required-field errors", () => {
  const errors = {
    "Full Name": "Full name is required",
    Email: "Email is required",
    Username: "Username is required",
    Password: "Password is required",
    "Confirm Password": "Please confirm your password",
  };
  Object.entries(errors).forEach(([field, message]) => {
    RegistrationPage.fieldError(field).should("contain.text", message);
  });
});

Then("the response identifies {string} as the only matching user", (label) => {
  cy.get("@lastResponse").then((response) => {
    const { content, totalElements } = response.body.data;
    expect(totalElements, "matching users").to.eq(1);
    expect(content, "user list").to.have.length(1);
    expect(content[0].username, "matching username").to.eq(nameOf(label));
    expect(content[0].role, "matching user role").to.eq("CLIENT");
  });
});

Then("the Admin user list shows Client {string} and excludes Admin accounts", (username) => {
  UsersPage.list().should("contain.text", nameOf(username)).and("not.contain.text", "admin");
});

Then("the Admin user list includes Client {string}", (username) => {
  UsersPage.list().should("contain.text", nameOf(username));
});

Then("the Admin user list excludes Client {string}", (username) => {
  UsersPage.list().should("not.contain.text", nameOf(username));
});

Then("the row for Client {string} shows status {string}", (username, status) => {
  UsersPage.row(nameOf(username)).should("contain.text", interpolate(status));
});
