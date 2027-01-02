import { Given, Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
import { UserApi } from "../../api/UserApi";
import { ctx, interpolate, nameOf, newName } from "../../context";
import { RegistrationPage } from "../../pages/M5-users/RegistrationPage";
import { UsersPage } from "../../pages/M5-users/UsersPage";
import { asAdmin, createClient } from "../../test_data";

function createTrackedClient(label, status) {
  createClient({ name: label, status });
  cy.then(() => {
    ctx.vars.restoreUserId = idOf(label);
    ctx.vars.restoreUsername = nameOf(label);
  });
}

afterEach(() => {
  const userId = ctx.vars.restoreUserId;
  const username = ctx.vars.restoreUsername;
  if (!userId || !username) return;

  return asAdmin((token) =>
    UserApi.list(token, { search: username, status: "ALL", page: 1, size: 10 }).then((response) => {
      expect(response.status, "Client status cleanup lookup").to.eq(200);
      const user = response.body.data.content.find((entry) => entry.id === userId);
      expect(user, "test Client remains listed").to.exist;
      if (user.status !== "INACTIVE") return;

      return UserApi.activate(token, userId).then((result) => {
        expect(result.status, "test Client reactivation cleanup").to.eq(200);
      });
    })
  );
});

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

Given("a Client with an active session exists", () => {
  const label = "Session Client";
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
    const userId = response.body.data.id;
    ctx.vars.restoreUserId = userId;
    ctx.vars.restoreUsername = username;
    return AccountApi.logInToClientApp({ username, password }).then((login) => {
      expect(login.status, "Client setup login").to.eq(200);
      ctx.vars.clientToken = login.body.data.token;
      ctx.vars.clientId = userId;
    });
  });
});

Given("the Admin deactivates that Client", () => {
  return asAdmin((token) =>
    UserApi.deactivate(token, ctx.vars.clientId).then((response) => {
      expect(response.status, "Client setup deactivation").to.eq(200);
    })
  );
});

Given("an inactive Client named {string} exists", (label) => {
  createTrackedClient(label, "Inactive");
});

Given("a Client named {string} exists", (label) => {
  createTrackedClient(label);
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

When("the admin deactivates Client {string}", (label) => {
  UserApi.deactivate(ctx.token, idOf(label)).as("lastResponse");
});

When("the admin activates Client {string}", (label) => {
  UserApi.activate(ctx.token, idOf(label)).as("lastResponse");
});

When("the Client checks their profile", () => {
  AccountApi.whoAmI(ctx.vars.clientToken).as("lastResponse");
});

When("a Client registration is submitted with:", (table) => {
  const body = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([field, value]) => [field, interpolate(value)])
  );
  AccountApi.register(body).as("lastResponse");
});

When("the Client registration form is opened", () => {
  RegistrationPage.open();
});

When("the visitor submits a Client registration with:", (table) => {
  const values = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([label, value]) => [label, interpolate(value)])
  );
  RegistrationPage.submit(values);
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

Then("the response shows Client {string} as the only result", (label) => {
  cy.get("@lastResponse").then((response) => {
    const { content, totalElements } = response.body.data;
    expect(totalElements, "matching user count").to.eq(1);
    expect(content, "matching user list").to.have.length(1);
    expect(content[0].username, "matching Client username").to.eq(nameOf(label));
    expect(content[0].role, "matching user role").to.eq("CLIENT");
  });
});

Then("the registration form shows every required field", () => {
  RegistrationPage.requiredFields.forEach((field) => {
    RegistrationPage.field(field).should("be.visible");
  });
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

Then("the registration field {string} shows error {string}", (field, message) => {
  RegistrationPage.fieldError(field).should("contain.text", message);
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
