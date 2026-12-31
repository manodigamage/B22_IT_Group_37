/**
 * Steps for example-api.feature. The step file of your module looks like this one: short steps that call an API
 * client or a page object, without addresses or locators. For a step that calls a page object, see "the visitor
 * logs in as ..." in common/login_steps.js.
 */
import { Then, When } from "@badeball/cypress-cucumber-preprocessor";
import { AccountApi } from "../../api/AccountApi";
import { CatalogApi } from "../../api/CatalogApi";
import { CategoryApi } from "../../api/CategoryApi";
import { ctx, idOf, nameOf, newName } from "../../context";

// .as("lastResponse") stores the answer for the shared checks, such as "the response status should be".
When("a login request is sent as {string} with the password {string}", (username, password) => {
  AccountApi.logInToAdminApp({ username, password }).as("lastResponse");
});

When("the admin renames the category {string} to {string}", (label, newLabel) => {
  CategoryApi.getById(ctx.token, idOf(label))
    .then((res) => {
      const { id, parentId } = res.body.data;
      return CategoryApi.update(ctx.token, id, { name: newName("category", newLabel), parentId });
    })
    .as("lastResponse");
});

Then("clients see the plant {string} in the category {string}", (plant, category) => {
  CatalogApi.getById(idOf(plant)).then((res) => {
    expect(res.body.data.name, "plant in the catalog").to.eq(nameOf(plant));
    expect(res.body.data.categoryName, "its category in the catalog").to.eq(nameOf(category));
  });
});
