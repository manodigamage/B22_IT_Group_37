import { Given, When } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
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

When("a Client registration is submitted with:", (table) => {
  const body = Object.fromEntries(
    Object.entries(table.rowsHash()).map(([field, value]) => [field, interpolate(value)])
  );
  AccountApi.register(body).as("lastResponse");
});
